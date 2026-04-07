"use client"

import { useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { getNegocioId, getNombreNegocio } from "@/lib/auth"
import { useLanguage } from "@/context/LanguageContext"
import { FileText, Sheet, X } from "lucide-react"

type Venta = {
  id: string
  referencia: string | null
  estado: string
  total: number
  costo_total: number
  created_at: string
  negocio_id: string
  origen: string | null
  vendedor_nombre: string | null
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("es-CR")
}

function EstadoBadge({ estado }: { estado: string }) {
  const estilos: Record<string, string> = {
    borrador: "bg-gray-700 text-white",
    pendiente: "bg-yellow-600 text-white",
    completada: "bg-green-600 text-white",
    anulada: "bg-red-600 text-white",
    draft: "bg-gray-700 text-white",
    pending: "bg-yellow-600 text-white",
    completed: "bg-green-600 text-white",
    voided: "bg-red-600 text-white",
  }
  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${estilos[estado] || "bg-gray-600 text-white"}`}>
      {estado}
    </span>
  )
}

export function SalesList() {
  const { t, formatCurrency } = useLanguage()
  const th = t.history
  const origins = t.origins as Record<string, string>

  const [ventas, setVentas] = useState<Venta[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState("")
  const [anulandoId, setAnulandoId] = useState<string | null>(null)
  const [nombreNegocio, setNombreNegocio] = useState("Mi Negocio")

  // Filtros
  const [filterDate, setFilterDate] = useState("")
  const [filterMonth, setFilterMonth] = useState("")
  const [filterYear, setFilterYear] = useState("")
  const [filterVendedor, setFilterVendedor] = useState("")

  // ── Carga ────────────────────────────────────────────────────────────────
  async function cargarVentas() {
    setCargando(true)
    setError("")
    let negocioId: string
    try {
      negocioId = await getNegocioId()
      const nombre = await getNombreNegocio()
      setNombreNegocio(nombre)
    } catch (e: any) {
      setError(e.message); setCargando(false); return
    }
    const { data, error } = await supabase
      .from("ventas")
      .select("id, referencia, estado, total, costo_total, created_at, negocio_id, origen, vendedor_nombre")
      .eq("negocio_id", negocioId)
      .order("created_at", { ascending: false })
    if (error) { setError(error.message); setCargando(false); return }
    setVentas((data as Venta[]) || [])
    setCargando(false)
  }

  useEffect(() => { cargarVentas() }, [])

  // ── Filtrado ─────────────────────────────────────────────────────────────
  const vendedoresDisponibles = useMemo(() => {
    const nombres = Array.from(
      new Set(ventas.map((v) => v.vendedor_nombre).filter(Boolean))
    ) as string[]
    return nombres.sort()
  }, [ventas])

  const ventasFiltradas = useMemo(() => {
    return ventas.filter((v) => {
      const d = v.created_at?.slice(0, 10) ?? ""
      const m = v.created_at?.slice(0, 7) ?? ""
      const y = v.created_at?.slice(0, 4) ?? ""
      if (filterDate && d !== filterDate) return false
      if (filterMonth && m !== filterMonth) return false
      if (filterYear && y !== filterYear) return false
      if (filterVendedor && v.vendedor_nombre !== filterVendedor) return false
      return true
    })
  }, [ventas, filterDate, filterMonth, filterYear, filterVendedor])

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(ventas.map((v) => v.created_at?.slice(0, 4)).filter(Boolean))) as string[]
    return years.sort().reverse()
  }, [ventas])

  const totalIngresos = useMemo(
    () => ventasFiltradas.reduce((s, v) => s + Number(v.total || 0), 0),
    [ventasFiltradas]
  )
  const totalGanancia = useMemo(
    () => ventasFiltradas.reduce((s, v) => s + (Number(v.total || 0) - Number(v.costo_total || 0)), 0),
    [ventasFiltradas]
  )

  function limpiarFiltros() {
    setFilterDate(""); setFilterMonth(""); setFilterYear(""); setFilterVendedor("")
  }

  function getOrigenLabel(origen: string | null) {
    if (!origen) return "-"
    return origins[origen] ?? origen
  }

  function getPeriodoLabel() {
    if (filterDate) return filterDate
    if (filterMonth) return filterMonth
    if (filterYear) return filterYear
    return th.pdfAllPeriods
  }

  // ── Anular ───────────────────────────────────────────────────────────────
  async function anularVenta(ventaId: string) {
    if (!confirm(th.confirmVoid)) return
    try {
      setAnulandoId(ventaId)
      const { error } = await supabase.rpc("anular_venta", { p_venta_id: ventaId })
      if (error) throw error
      alert(th.voidSuccess)
      await cargarVentas()
    } catch (e: any) {
      alert(`${th.voidError}: ${e.message}`)
    } finally {
      setAnulandoId(null)
    }
  }

  // ── Exportar PDF ─────────────────────────────────────────────────────────
  async function exportarPDF() {
    const { default: jsPDF } = await import("jspdf")
    const { default: autoTable } = await import("jspdf-autotable")

    const doc = new jsPDF()
    const pageW = doc.internal.pageSize.getWidth()

    doc.setFontSize(16)
    doc.setTextColor(30, 30, 30)
    doc.text("Stocksy", 14, 16)

    doc.setFontSize(11)
    doc.setTextColor(80, 80, 80)
    doc.text(`${th.pdfBusiness}: ${nombreNegocio}`, 14, 25)
    doc.text(`${th.pdfPeriod}: ${getPeriodoLabel()}`, 14, 31)
    doc.text(`${th.pdfGenerated}: ${new Date().toLocaleString("es-CR")}`, 14, 37)

    doc.setDrawColor(249, 115, 22)
    doc.setLineWidth(0.5)
    doc.line(14, 41, pageW - 14, 41)

    autoTable(doc, {
      startY: 46,
      head: [[
        th.colRef, th.colDate, th.colOrigin, "Vendedor",
        th.colTotal, th.colProfit, th.colStatus,
      ]],
      body: ventasFiltradas.map((v) => [
        v.referencia || v.id.slice(0, 8),
        formatDate(v.created_at),
        getOrigenLabel(v.origen),
        v.vendedor_nombre || "-",
        formatCurrency(v.total),
        formatCurrency(Number(v.total || 0) - Number(v.costo_total || 0)),
        v.estado,
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [249, 115, 22], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 248, 248] },
    })

    const finalY: number = (doc as any).lastAutoTable.finalY + 8
    doc.setFontSize(10)
    doc.setTextColor(30, 30, 30)
    doc.text(`${th.totalRevenue}: ${formatCurrency(totalIngresos)}`, 14, finalY)
    doc.text(`${th.totalProfit}: ${formatCurrency(totalGanancia)}`, 14, finalY + 7)

    doc.save(`stocksy-historial-${new Date().toISOString().slice(0, 10)}.pdf`)
  }

  // ── Exportar Excel ───────────────────────────────────────────────────────
  async function exportarExcel() {
    const XLSX = await import("xlsx")

    const rows = ventasFiltradas.map((v) => ({
      [th.colRef]: v.referencia || v.id.slice(0, 8),
      [th.colDate]: formatDate(v.created_at),
      [th.colOrigin]: getOrigenLabel(v.origen),
      "Vendedor": v.vendedor_nombre || "-",
      [th.colTotal]: Number(v.total || 0),
      [th.colProfit]: Number(v.total || 0) - Number(v.costo_total || 0),
      [th.colStatus]: v.estado,
    }))

    rows.push({} as any)
    rows.push({ [th.colRef]: `${th.totalRevenue}:`, [th.colTotal]: totalIngresos } as any)
    rows.push({ [th.colRef]: `${th.totalProfit}:`, [th.colTotal]: totalGanancia } as any)

    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, th.title.slice(0, 31))
    XLSX.writeFile(wb, `stocksy-historial-${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  // ── Render ────────────────────────────────────────────────────────────────
  const hasFilters = filterDate || filterMonth || filterYear || filterVendedor

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-3 gap-2 flex-wrap">
        <div>
          <h1 className="text-lg font-bold text-[var(--txt)]">{th.title}</h1>
          <p className="text-[11px] text-[var(--mut)]">{ventas.length} {th.subtitle}</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={exportarPDF}
            disabled={ventasFiltradas.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--surf)] border border-[var(--bord)] text-[var(--txt)] hover:bg-[var(--surf2)] disabled:opacity-40 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-[var(--red)]" />
            {th.exportPDF}
          </button>
          <button
            onClick={exportarExcel}
            disabled={ventasFiltradas.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--surf)] border border-[var(--bord)] text-[var(--txt)] hover:bg-[var(--surf2)] disabled:opacity-40 transition-colors"
          >
            <Sheet className="w-3.5 h-3.5 text-[var(--grn)]" />
            {th.exportExcel}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg px-3 py-2.5 mb-3 flex flex-wrap items-center gap-2">
        <input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          title={th.filterDay}
          className="h-7 px-2 rounded-md border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)] text-[11px] focus:outline-none focus:border-[var(--acc)] cursor-pointer"
        />
        <input
          type="month"
          value={filterMonth}
          onChange={(e) => setFilterMonth(e.target.value)}
          title={th.filterMonth}
          className="h-7 px-2 rounded-md border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)] text-[11px] focus:outline-none focus:border-[var(--acc)] cursor-pointer"
        />
        <select
          value={filterYear}
          onChange={(e) => setFilterYear(e.target.value)}
          className="h-7 px-2 rounded-md border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)] text-[11px] focus:outline-none focus:border-[var(--acc)] cursor-pointer"
        >
          <option value="">{th.allYears}</option>
          {availableYears.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        {/* Filtro vendedor */}
        {vendedoresDisponibles.length > 0 && (
          <select
            value={filterVendedor}
            onChange={(e) => setFilterVendedor(e.target.value)}
            className="h-7 px-2 rounded-md border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)] text-[11px] focus:outline-none focus:border-[var(--acc)] cursor-pointer"
          >
            <option value="">Todos los vendedores</option>
            {vendedoresDisponibles.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        )}

        {hasFilters && (
          <button
            onClick={limpiarFiltros}
            className="flex items-center gap-1 h-7 px-2.5 rounded-md text-[11px] font-semibold border border-[var(--bord)] text-[var(--mut)] hover:text-[var(--txt)] hover:bg-[var(--surf2)] transition-colors"
          >
            <X className="w-3 h-3" />{th.clearFilters}
          </button>
        )}

        <div className="ml-auto flex items-center gap-4 text-[11px]">
          <span className="text-[var(--mut)]">
            {th.showing} <strong className="text-[var(--txt)]">{ventasFiltradas.length}</strong> {th.salesWord}
          </span>
          <span>
            <span className="text-[var(--mut)]">{th.totalRevenue}: </span>
            <span className="font-mono font-bold text-[var(--acc)]">{formatCurrency(totalIngresos)}</span>
          </span>
          <span>
            <span className="text-[var(--mut)]">{th.totalProfit}: </span>
            <span className="font-mono font-bold text-[var(--grn)]">{formatCurrency(totalGanancia)}</span>
          </span>
        </div>
      </div>

      {/* States */}
      {cargando && (
        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-4 text-[var(--mut)] text-sm">
          {th.loading}
        </div>
      )}
      {error && (
        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-4 text-red-400 text-sm">
          {th.errorPrefix}: {error}
        </div>
      )}

      {/* Table */}
      {!cargando && !error && (
        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg overflow-hidden">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                {[th.colRef, th.colStatus, th.colDate, th.colOrigin, "Vendedor", th.colTotal, th.colCost, th.colProfit, th.colAction].map((h, i) => (
                  <th
                    key={h}
                    className={`px-3 py-2 text-[10px] text-[var(--mut)] border-b border-[var(--bord)] whitespace-nowrap ${
                      i >= 5 && i <= 7 ? "text-right" : i === 8 ? "text-center" : "text-left"
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ventasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-3 py-6 text-center text-[var(--mut)]">—</td>
                </tr>
              ) : (
                ventasFiltradas.map((venta) => {
                  const ganancia = Number(venta.total || 0) - Number(venta.costo_total || 0)
                  return (
                    <tr key={venta.id} className="border-b border-[var(--bord)] hover:bg-[var(--surf2)]">
                      <td className="px-3 py-2 text-[var(--txt)] font-medium">
                        {venta.referencia || venta.id.slice(0, 8)}
                      </td>
                      <td className="px-3 py-2">
                        <EstadoBadge estado={venta.estado} />
                      </td>
                      <td className="px-3 py-2 text-[var(--mut)] whitespace-nowrap">
                        {formatDate(venta.created_at)}
                      </td>
                      <td className="px-3 py-2 text-[var(--mut)]">
                        {getOrigenLabel(venta.origen)}
                      </td>
                      <td className="px-3 py-2 text-[var(--mut)]">
                        {venta.vendedor_nombre || <span className="text-[var(--bord)]">—</span>}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-[var(--txt)]">
                        {formatCurrency(venta.total)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-[var(--mut)]">
                        {formatCurrency(venta.costo_total)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-[var(--grn)]">
                        {formatCurrency(ganancia)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {venta.estado !== "anulada" && (
                          <button
                            onClick={() => anularVenta(venta.id)}
                            disabled={anulandoId === venta.id}
                            className="bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded text-[10px] font-semibold disabled:opacity-50"
                          >
                            {anulandoId === venta.id ? "..." : th.void}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
