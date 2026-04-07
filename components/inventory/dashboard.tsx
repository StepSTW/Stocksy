"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { getNegocioId } from "@/lib/auth"
import { useLanguage } from "@/context/LanguageContext"

type Producto = {
  id: string
  nombre: string
  precio: number
  costo: number
  stock_actual: number
  stock_minimo: number
  unidad: string | null
}

type Venta = {
  id: string
  total: number
  costo_total: number
  created_at: string
  estado: string
  vendedor_nombre: string | null
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-3">
      <div className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide mb-1.5">{label}</div>
      <div className={`text-xl font-bold font-mono leading-tight ${color}`}>{value}</div>
    </div>
  )
}

function StatCardWithSub({ label, value, color, sub }: { label: string; value: string; color: string; sub?: string }) {
  return (
    <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-3">
      <div className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide mb-1.5">{label}</div>
      <div className={`text-xl font-bold font-mono leading-tight ${color}`}>{value}</div>
      {sub && <div className="text-[10px] text-[var(--mut)] mt-0.5">{sub}</div>}
    </div>
  )
}

function RevenueChart({ ventas }: { ventas: Venta[] }) {
  const { t } = useLanguage()
  const ultimasVentas = ventas.slice(-18)
  const chartData = ultimasVentas.map((v) => ({
    rev: Number(v.total || 0),
    profit: Number((v.total || 0) - (v.costo_total || 0)),
  }))
  const maxRev = Math.max(...chartData.map((d) => d.rev), 1)

  return (
    <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-3.5">
      <div className="text-[11px] font-semibold mb-3 text-[var(--txt)]">{t.dashboard.revenueChart}</div>
      <div className="h-[120px] relative overflow-hidden">
        <div className="flex items-end gap-[3px] h-full px-1">
          {chartData.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-[11px] text-[var(--mut)]">
              {t.dashboard.noSales}
            </div>
          ) : (
            chartData.map((d, i) => {
              const revHeight = Math.max(6, Math.round((d.rev / maxRev) * 90))
              const profitHeight = Math.max(3, Math.round((Math.max(d.profit, 0) / maxRev) * 90))
              return (
                <div key={i} className="flex-1 flex flex-col items-center justify-end gap-0.5 h-full">
                  <div className="rounded-t-sm min-w-[6px] bg-[var(--grn)] opacity-90" style={{ height: `${profitHeight}px`, width: "6px" }} />
                  <div className="rounded-t-sm min-w-[6px] bg-[var(--acc)] opacity-70" style={{ height: `${revHeight}px`, width: "6px" }} />
                </div>
              )
            })
          )}
        </div>
      </div>
      <div className="flex gap-3 mt-2">
        <div className="flex items-center gap-1 text-[10px] text-[var(--mut)]">
          <div className="w-2.5 h-[3px] bg-[var(--acc)] rounded-sm" />{t.dashboard.revenue}
        </div>
        <div className="flex items-center gap-1 text-[10px] text-[var(--mut)]">
          <div className="w-2.5 h-[3px] bg-[var(--grn)] rounded-sm" />{t.dashboard.netProfit}
        </div>
      </div>
    </div>
  )
}

function InventoryCard({ productos }: { productos: Producto[] }) {
  const { t, formatCurrency } = useLanguage()
  const totalProducts = productos.length
  const totalUnits = productos.reduce((sum, p) => sum + Number(p.stock_actual || 0), 0)
  const costValue = productos.reduce((sum, p) => sum + Number(p.stock_actual || 0) * Number(p.costo || 0), 0)
  const retailValue = productos.reduce((sum, p) => sum + Number(p.stock_actual || 0) * Number(p.precio || 0), 0)

  const rows = [
    { label: t.dashboard.totalProducts, value: totalProducts.toString(), color: "text-[var(--txt)]" },
    { label: t.dashboard.unitsInStock, value: totalUnits.toString(), color: "text-[var(--blu)]" },
    { label: t.dashboard.costValue, value: formatCurrency(costValue), color: "text-[var(--mut)]" },
    { label: t.dashboard.retailValue, value: formatCurrency(retailValue), color: "text-[var(--acc)]" },
  ]

  return (
    <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-3.5">
      <div className="text-[11px] font-semibold mb-3 text-[var(--txt)]">{t.dashboard.inventory}</div>
      <div className="flex flex-col">
        {rows.map((row, i) => (
          <div key={row.label} className={`flex justify-between py-1.5 text-[11px] ${i < rows.length - 1 ? "border-b border-[var(--bord)]" : ""}`}>
            <span className="text-[var(--mut)]">{row.label}</span>
            <span className={`font-mono font-bold ${row.color}`}>{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function LowStockAlerts({ productos }: { productos: Producto[] }) {
  const { t } = useLanguage()
  const lowStock = productos.filter((p) => Number(p.stock_actual || 0) <= Number(p.stock_minimo || 0))

  return (
    <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-3.5">
      <div className="flex justify-between items-center mb-2.5">
        <div className="text-[11px] font-semibold text-[var(--txt)] flex items-center gap-1">
          <span>⚠️</span> {t.dashboard.lowStockTitle}
          <span className="ml-1 inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[rgba(239,68,68,0.15)] text-[var(--red)]">
            {lowStock.length}
          </span>
        </div>
      </div>
      {lowStock.length === 0 && (
        <div className="text-[11px] text-[var(--mut)]">{t.dashboard.noLowStock}</div>
      )}
      {lowStock.map((p, i) => (
        <div key={p.id} className={`flex justify-between items-center py-1.5 ${i < lowStock.length - 1 ? "border-b border-[var(--bord)]" : ""}`}>
          <div>
            <div className="text-[11px] font-medium text-[var(--txt)]">{p.nombre}</div>
            <div className="text-[10px] text-[var(--mut)]">{t.dashboard.minUnits} {p.stock_minimo} uds</div>
          </div>
          <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold ${
            Number(p.stock_actual || 0) === 0
              ? "bg-[rgba(239,68,68,0.15)] text-[var(--red)]"
              : "bg-[rgba(234,179,8,0.15)] text-[var(--yel)]"
          }`}>
            {p.stock_actual} {p.unidad || "unidad"}
          </span>
        </div>
      ))}
    </div>
  )
}

function TopProducts({ productos }: { productos: Producto[] }) {
  const { t, formatCurrency } = useLanguage()
  const top = [...productos]
    .sort((a, b) => Number(b.precio || 0) * Number(b.stock_actual || 0) - Number(a.precio || 0) * Number(a.stock_actual || 0))
    .slice(0, 3)
    .map((p, index) => ({
      rank: index + 1,
      name: p.nombre,
      revenue: Number(p.precio || 0) * Number(p.stock_actual || 0),
      profit: (Number(p.precio || 0) - Number(p.costo || 0)) * Number(p.stock_actual || 0),
    }))

  return (
    <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-3.5">
      <div className="text-[11px] font-semibold mb-2.5 text-[var(--txt)]">
        <span>🏆</span> {t.dashboard.topProducts}
      </div>
      {top.length === 0 && <div className="text-[11px] text-[var(--mut)]">{t.dashboard.noProducts}</div>}
      {top.map((p) => (
        <div key={p.rank} className="flex items-center gap-2 py-1.5">
          <div className={`w-[18px] h-[18px] rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 ${
            p.rank === 1 ? "bg-[var(--acc)] text-white" : "bg-[var(--surf2)] text-[var(--mut)]"
          }`}>
            {p.rank}
          </div>
          <div className="text-[11px] font-medium flex-1 truncate text-[var(--txt)]">{p.name}</div>
          <div className="text-right">
            <div className="font-mono text-[11px] font-bold text-[var(--txt)]">{formatCurrency(p.revenue)}</div>
            <div className="text-[10px] text-[var(--grn)]">+{formatCurrency(p.profit)}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

function VentasPorVendedor({ ventas }: { ventas: Venta[] }) {
  const { t, formatCurrency } = useLanguage()

  const resumen = ventas.reduce<Record<string, { total: number; cantidad: number }>>((acc, v) => {
    const nombre = v.vendedor_nombre || t.dashboard.unassigned
    if (!acc[nombre]) acc[nombre] = { total: 0, cantidad: 0 }
    acc[nombre].total += Number(v.total || 0)
    acc[nombre].cantidad += 1
    return acc
  }, {})

  const filas = Object.entries(resumen)
    .map(([nombre, { total, cantidad }]) => ({ nombre, total, cantidad }))
    .sort((a, b) => b.total - a.total)

  if (filas.length === 0) return null

  return (
    <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-3.5">
      <div className="text-[11px] font-semibold mb-3 text-[var(--txt)]">👤 {t.dashboard.salesByVendedor}</div>
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr>
            <th className="text-left text-[10px] text-[var(--mut)] pb-1.5 font-semibold">{t.dashboard.vendedorHeader}</th>
            <th className="text-right text-[10px] text-[var(--mut)] pb-1.5 font-semibold">{t.dashboard.salesHeader}</th>
            <th className="text-right text-[10px] text-[var(--mut)] pb-1.5 font-semibold">{t.dashboard.totalHeader}</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={f.nombre} className={i < filas.length - 1 ? "border-b border-[var(--bord)]" : ""}>
              <td className="py-1.5 text-[var(--txt)]">{f.nombre}</td>
              <td className="py-1.5 text-right text-[var(--mut)]">{f.cantidad}</td>
              <td className="py-1.5 text-right font-mono font-bold text-[var(--acc)]">{formatCurrency(f.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Dashboard() {
  const { t, formatCurrency } = useLanguage()
  const [productos, setProductos] = useState<Producto[]>([])
  const [ventas, setVentas] = useState<Venta[]>([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    async function cargarDashboard() {
      setCargando(true)
      let negocioId: string
      try {
        negocioId = await getNegocioId()
      } catch (e: any) {
        console.error("Error obteniendo negocio_id:", e.message)
        setCargando(false)
        return
      }
      const { data: productosData } = await supabase
        .from("productos")
        .select("id, nombre, precio, costo, stock_actual, stock_minimo, unidad")
        .eq("negocio_id", negocioId)
      const { data: ventasData } = await supabase
        .from("ventas")
        .select("id, total, costo_total, created_at, estado, vendedor_nombre")
        .eq("negocio_id", negocioId)
        .order("created_at", { ascending: true })
      setProductos(productosData || [])
      setVentas(ventasData || [])
      setCargando(false)
    }
    cargarDashboard()
  }, [])

  const hoy = new Date().toISOString().slice(0, 10)
  const mesActual = new Date().toISOString().slice(0, 7)
  const ventasCompletadas = ventas.filter((v) => v.estado === "completada")
  const ventasHoy = ventasCompletadas.filter((v) => v.created_at?.slice(0, 10) === hoy)
  const ventasMes = ventasCompletadas.filter((v) => v.created_at?.slice(0, 7) === mesActual)

  const ingresosHoy = ventasHoy.reduce((acc, v) => acc + Number(v.total || 0), 0)
  const costosHoy = ventasHoy.reduce((acc, v) => acc + Number(v.costo_total || 0), 0)
  const ingresosMes = ventasMes.reduce((acc, v) => acc + Number(v.total || 0), 0)
  const costosMes = ventasMes.reduce((acc, v) => acc + Number(v.costo_total || 0), 0)
  const gananciaMes = ingresosMes - costosMes
  const ticketPromMes = ventasMes.length > 0 ? ingresosMes / ventasMes.length : 0
  const margenMes = ingresosMes > 0 ? ((gananciaMes / ingresosMes) * 100).toFixed(1) : "0.0"

  return (
    <div>
      <h1 className="text-lg font-bold mb-1 text-[var(--txt)]">{t.dashboard.title}</h1>
      <p className="text-[11px] text-[var(--mut)] mb-4">{t.dashboard.subtitle}</p>

      {cargando && (
        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-4 text-[var(--mut)] text-sm mb-4">
          {t.dashboard.loading}
        </div>
      )}

      {!cargando && (
        <>
          <div className="text-[10px] text-[var(--mut)] font-bold uppercase tracking-wider mb-2">{t.dashboard.today}</div>
          <div className="grid grid-cols-4 gap-2.5 mb-3.5">
            <StatCard label={t.dashboard.salesToday} value={String(ventasHoy.length)} color="text-[var(--txt)]" />
            <StatCard label={t.dashboard.revenueToday} value={formatCurrency(ingresosHoy)} color="text-[var(--acc)]" />
            <StatCard label={t.dashboard.profitToday} value={formatCurrency(ingresosHoy - costosHoy)} color="text-[var(--grn)]" />
            <StatCard label={t.dashboard.costToday} value={formatCurrency(costosHoy)} color="text-[var(--red)]" />
          </div>

          <div className="text-[10px] text-[var(--mut)] font-bold uppercase tracking-wider mb-2">{t.dashboard.thisMonth}</div>
          <div className="grid grid-cols-4 gap-2.5 mb-3.5">
            <StatCard label={t.dashboard.totalSales} value={String(ventasMes.length)} color="text-[var(--txt)]" />
            <StatCard label={t.dashboard.revenue} value={formatCurrency(ingresosMes)} color="text-[var(--acc)]" />
            <StatCardWithSub label={t.dashboard.netProfit} value={formatCurrency(gananciaMes)} color="text-[var(--grn)]" sub={`${t.dashboard.margin}: ${margenMes}%`} />
            <StatCard label={t.dashboard.avgTicket} value={formatCurrency(Math.round(ticketPromMes))} color="text-[var(--blu)]" />
          </div>

          <div className="grid grid-cols-2 gap-2.5 mb-2.5">
            <RevenueChart ventas={ventasCompletadas} />
            <InventoryCard productos={productos} />
          </div>

          <div className="grid grid-cols-2 gap-2.5 mb-2.5">
            <LowStockAlerts productos={productos} />
            <TopProducts productos={productos} />
          </div>

          <VentasPorVendedor ventas={ventasCompletadas} />
        </>
      )}
    </div>
  )
}
