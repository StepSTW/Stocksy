"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { getNegocioId } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, X } from "lucide-react"

type Vendedor = {
  id: string
  nombre: string
  activo: boolean
  created_at: string
}

export function VendedoresPage() {
  const [vendedores, setVendedores] = useState<Vendedor[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState("")
  const [modalAbierto, setModalAbierto] = useState(false)
  const [nombre, setNombre] = useState("")
  const [guardando, setGuardando] = useState(false)
  const [errorModal, setErrorModal] = useState("")

  async function cargarVendedores() {
    setCargando(true)
    setError("")
    try {
      const negocioId = await getNegocioId()
      const { data, error } = await supabase
        .from("vendedores")
        .select("*")
        .eq("negocio_id", negocioId)
        .order("nombre", { ascending: true })
      if (error) { setError(error.message); return }
      setVendedores((data as Vendedor[]) || [])
    } catch (e: any) {
      setError(e.message || "Error cargando vendedores")
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargarVendedores() }, [])

  function abrirModal() { setNombre(""); setErrorModal(""); setModalAbierto(true) }
  function cerrarModal() { setModalAbierto(false); setErrorModal("") }

  async function guardarVendedor(e: React.FormEvent) {
    e.preventDefault()
    setErrorModal("")
    if (!nombre.trim()) { setErrorModal("El nombre es obligatorio"); return }
    try {
      setGuardando(true)
      const negocioId = await getNegocioId()
      const { error } = await supabase.from("vendedores").insert([{
        negocio_id: negocioId,
        nombre: nombre.trim(),
      }])
      if (error) { setErrorModal(error.message); return }
      cerrarModal()
      await cargarVendedores()
    } catch (e: any) {
      setErrorModal(e.message || "Error guardando vendedor")
    } finally {
      setGuardando(false)
    }
  }

  async function toggleActivo(vendedor: Vendedor) {
    const { error } = await supabase
      .from("vendedores")
      .update({ activo: !vendedor.activo })
      .eq("id", vendedor.id)
    if (!error) {
      setVendedores((prev) =>
        prev.map((v) => v.id === vendedor.id ? { ...v, activo: !v.activo } : v)
      )
    }
  }

  const activos = vendedores.filter((v) => v.activo)
  const inactivos = vendedores.filter((v) => !v.activo)

  return (
    <div>
      <div className="flex justify-between items-start mb-3">
        <div>
          <h1 className="text-lg font-bold text-[var(--txt)]">Vendedores</h1>
          <p className="text-[11px] text-[var(--mut)]">
            {activos.length} activos · {inactivos.length} inactivos
          </p>
        </div>
        <Button onClick={abrirModal} className="bg-[var(--acc)] hover:bg-[#ea580c] text-white text-[11px] font-semibold px-3.5 py-1.5 h-auto">
          <Plus className="w-3 h-3 mr-1" /> Nuevo vendedor
        </Button>
      </div>

      {cargando && (
        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-4 text-[var(--mut)] text-sm">
          Cargando...
        </div>
      )}
      {error && (
        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-4 text-red-400 text-sm">
          {error}
        </div>
      )}

      {!cargando && !error && (
        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg overflow-hidden">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                <th className="px-3 py-2 text-[10px] text-[var(--mut)] border-b border-[var(--bord)] text-left font-semibold">Nombre</th>
                <th className="px-3 py-2 text-[10px] text-[var(--mut)] border-b border-[var(--bord)] text-left font-semibold">Desde</th>
                <th className="px-3 py-2 text-[10px] text-[var(--mut)] border-b border-[var(--bord)] text-center font-semibold">Estado</th>
                <th className="px-3 py-2 text-[10px] text-[var(--mut)] border-b border-[var(--bord)] text-center font-semibold">Acción</th>
              </tr>
            </thead>
            <tbody>
              {vendedores.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-[var(--mut)]">
                    No hay vendedores. Agrega uno para empezar.
                  </td>
                </tr>
              ) : (
                vendedores.map((v) => (
                  <tr key={v.id} className="border-b border-[var(--bord)] hover:bg-[var(--surf2)]">
                    <td className="px-3 py-2.5 font-medium text-[var(--txt)]">{v.nombre}</td>
                    <td className="px-3 py-2.5 text-[var(--mut)]">
                      {new Date(v.created_at).toLocaleDateString("es-CR")}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        v.activo
                          ? "bg-green-500/15 text-green-400"
                          : "bg-[var(--surf2)] text-[var(--mut)]"
                      }`}>
                        {v.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <button
                        onClick={() => toggleActivo(v)}
                        className={`px-2.5 py-1 rounded text-[10px] font-semibold transition-colors ${
                          v.activo
                            ? "bg-[var(--surf2)] text-[var(--mut)] hover:text-[var(--red)] hover:bg-[rgba(239,68,68,0.1)]"
                            : "bg-[rgba(249,115,22,0.12)] text-[var(--acc)] hover:bg-[rgba(249,115,22,0.22)]"
                        }`}
                      >
                        {v.activo ? "Desactivar" : "Activar"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal nuevo vendedor */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={(e) => { if (e.target === e.currentTarget) cerrarModal() }}>
          <div className="bg-[var(--bg)] border border-[var(--bord)] rounded-xl shadow-2xl w-full max-w-xs mx-4">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--bord)]">
              <h2 className="text-sm font-semibold text-[var(--txt)]">Nuevo vendedor</h2>
              <button onClick={cerrarModal} className="text-[var(--mut)] hover:text-[var(--txt)] transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={guardarVendedor} className="p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">Nombre</label>
                <Input
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej: Juan Pérez"
                  className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8"
                  autoFocus
                />
              </div>
              {errorModal && <p className="text-[11px] text-red-400">{errorModal}</p>}
              <div className="flex gap-2 pt-1">
                <Button type="button" onClick={cerrarModal} variant="outline"
                  className="flex-1 text-[11px] h-8 border-[var(--bord)] text-[var(--mut)] hover:text-[var(--txt)]">
                  Cancelar
                </Button>
                <Button type="submit" disabled={guardando}
                  className="flex-1 bg-[var(--acc)] hover:bg-[#ea580c] text-white text-[11px] h-8 font-semibold disabled:opacity-60">
                  {guardando ? "Guardando..." : "Guardar"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
