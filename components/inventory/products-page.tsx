"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, X, ImageIcon, MoreHorizontal } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"
import { getNegocioId } from "@/lib/auth"
import { useLanguage } from "@/context/LanguageContext"

type Producto = {
  id: string
  nombre: string
  sku: string
  categoria_id: string | null
  precio: number
  costo: number
  stock_actual: number
  stock_minimo: number
  unidad: string | null
  negocio_id: string
  imagen_url: string | null
}

type NuevoProducto = {
  nombre: string
  sku: string
  precio: string
  costo: string
  stock: string
}

type EditForm = {
  nombre: string
  sku: string
  precio: string
  costo: string
  stock_minimo: string
}

function calculateMargin(precio: number, costo: number) {
  if (!precio || precio <= 0) return "0.0"
  return (((precio - costo) / precio) * 100).toFixed(1)
}

const FORM_INICIAL: NuevoProducto = { nombre: "", sku: "", precio: "", costo: "", stock: "" }
const EDIT_INICIAL: EditForm = { nombre: "", sku: "", precio: "", costo: "", stock_minimo: "" }

const TRIAL_PRODUCT_LIMIT = 10

export function ProductsPage({
  suscripcionActiva = true,
  trialActivo = false,
}: {
  suscripcionActiva?: boolean
  trialActivo?: boolean
}) {
  const { t, formatCurrency } = useLanguage()
  const [productos, setProductos] = useState<Producto[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState("")

  // Menú contextual
  const [menuAbierto, setMenuAbierto] = useState<string | null>(null)

  // Modal nuevo producto
  const [modalAbierto, setModalAbierto] = useState(false)
  const [form, setForm] = useState<NuevoProducto>(FORM_INICIAL)
  const [guardando, setGuardando] = useState(false)
  const [errorModal, setErrorModal] = useState("")
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>("")

  // Modal editar
  const [editProducto, setEditProducto] = useState<Producto | null>(null)
  const [editForm, setEditForm] = useState<EditForm>(EDIT_INICIAL)
  const [editImageFile, setEditImageFile] = useState<File | null>(null)
  const [editImagePreview, setEditImagePreview] = useState("")
  const [editGuardando, setEditGuardando] = useState(false)
  const [editError, setEditError] = useState("")

  // Modal eliminar
  const [eliminarProducto, setEliminarProducto] = useState<Producto | null>(null)
  const [deletePassword, setDeletePassword] = useState("")
  const [deleteError, setDeleteError] = useState("")
  const [deleteGuardando, setDeleteGuardando] = useState(false)

  // Modal upgrade (trial limit)
  const [modalUpgrade, setModalUpgrade] = useState(false)

  // Modal reabastecer
  const [restockProducto, setRestockProducto] = useState<Producto | null>(null)
  const [restockCantidad, setRestockCantidad] = useState("")
  const [restockGuardando, setRestockGuardando] = useState(false)
  const [restockError, setRestockError] = useState("")

  // Preview imagen
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // Cerrar menú al hacer clic fuera
  useEffect(() => {
    if (!menuAbierto) return
    const close = () => setMenuAbierto(null)
    document.addEventListener("click", close)
    return () => document.removeEventListener("click", close)
  }, [menuAbierto])

  async function cargarProductos() {
    try {
      setCargando(true)
      setError("")
      const negocioId = await getNegocioId()
      const { data, error } = await supabase
        .from("productos")
        .select("*")
        .eq("negocio_id", negocioId)
        .order("nombre", { ascending: true })
      if (error) { setError(error.message); setCargando(false); return }
      setProductos((data as Producto[]) || [])
    } catch (e: any) {
      setError(e.message || "Error cargando productos")
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargarProductos() }, [])

  // ── Upload imagen ─────────────────────────────────────────────────────────
  async function uploadImagen(file: File, negocioId: string): Promise<string | null> {
    const ext = file.name.split(".").pop() || "jpg"
    const path = `${negocioId}/${Date.now()}.${ext}`
    const { error } = await supabase.storage.from("productos").upload(path, file, { upsert: true })
    if (error) return null
    const { data: { publicUrl } } = supabase.storage.from("productos").getPublicUrl(path)
    return publicUrl
  }

  // ── Nuevo producto ────────────────────────────────────────────────────────
  function abrirModal() {
    if (!suscripcionActiva && trialActivo && productos.length >= TRIAL_PRODUCT_LIMIT) {
      setModalUpgrade(true)
      return
    }
    setForm(FORM_INICIAL)
    setErrorModal("")
    setImageFile(null)
    setImagePreview("")
    setModalAbierto(true)
  }

  function cerrarModal() {
    setModalAbierto(false)
    setErrorModal("")
    setImageFile(null)
    setImagePreview("")
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  async function guardarProducto(e: React.FormEvent) {
    e.preventDefault()
    setErrorModal("")
    if (!form.nombre.trim()) { setErrorModal(t.products.errName); return }
    if (!form.sku.trim()) { setErrorModal(t.products.errSku); return }
    const precio = parseFloat(form.precio)
    const costo = parseFloat(form.costo)
    const stock = parseInt(form.stock, 10)
    if (isNaN(precio) || precio < 0) { setErrorModal(t.products.errPrice); return }
    if (isNaN(costo) || costo < 0) { setErrorModal(t.products.errCost); return }
    if (isNaN(stock) || stock < 0) { setErrorModal(t.products.errStock); return }
    try {
      setGuardando(true)
      const negocioId = await getNegocioId()
      let imagen_url: string | null = null
      if (imageFile) imagen_url = await uploadImagen(imageFile, negocioId)
      const { error } = await supabase.from("productos").insert([{
        negocio_id: negocioId,
        nombre: form.nombre.trim(),
        sku: form.sku.trim().toUpperCase(),
        precio, costo,
        stock_actual: stock,
        stock_minimo: 0,
        imagen_url,
      }])
      if (error) { setErrorModal(error.message); return }
      cerrarModal()
      await cargarProductos()
    } catch (e: any) {
      setErrorModal(e.message || "Error guardando producto")
    } finally {
      setGuardando(false)
    }
  }

  // ── Editar producto ───────────────────────────────────────────────────────
  function abrirEdit(p: Producto) {
    setEditProducto(p)
    setEditForm({
      nombre: p.nombre,
      sku: p.sku,
      precio: String(p.precio),
      costo: String(p.costo),
      stock_minimo: String(p.stock_minimo),
    })
    setEditImageFile(null)
    setEditImagePreview("")
    setEditError("")
  }

  function cerrarEdit() {
    setEditProducto(null)
    setEditError("")
    setEditImageFile(null)
    setEditImagePreview("")
  }

  function handleEditChange(e: React.ChangeEvent<HTMLInputElement>) {
    setEditForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function handleEditImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setEditImageFile(file)
    setEditImagePreview(URL.createObjectURL(file))
  }

  async function guardarEdit(e: React.FormEvent) {
    e.preventDefault()
    setEditError("")
    if (!editForm.nombre.trim()) { setEditError(t.products.errName); return }
    if (!editForm.sku.trim()) { setEditError(t.products.errSku); return }
    const precio = parseFloat(editForm.precio)
    const costo = parseFloat(editForm.costo)
    const stock_minimo = parseInt(editForm.stock_minimo, 10)
    if (isNaN(precio) || precio < 0) { setEditError(t.products.errPrice); return }
    if (isNaN(costo) || costo < 0) { setEditError(t.products.errCost); return }
    if (isNaN(stock_minimo) || stock_minimo < 0) { setEditError(t.products.errStock); return }
    try {
      setEditGuardando(true)
      const negocioId = await getNegocioId()
      let imagen_url = editProducto!.imagen_url
      if (editImageFile) {
        const uploaded = await uploadImagen(editImageFile, negocioId)
        if (uploaded) imagen_url = uploaded
      }
      const { error } = await supabase.from("productos").update({
        nombre: editForm.nombre.trim(),
        sku: editForm.sku.trim().toUpperCase(),
        precio, costo, stock_minimo, imagen_url,
      }).eq("id", editProducto!.id)
      if (error) { setEditError(error.message); return }
      cerrarEdit()
      await cargarProductos()
    } catch (e: any) {
      setEditError(e.message || "Error")
    } finally {
      setEditGuardando(false)
    }
  }

  // ── Eliminar producto ─────────────────────────────────────────────────────
  function abrirEliminar(p: Producto) {
    setEliminarProducto(p)
    setDeletePassword("")
    setDeleteError("")
  }

  function cerrarEliminar() {
    setEliminarProducto(null)
    setDeletePassword("")
    setDeleteError("")
  }

  async function confirmarEliminar(e: React.FormEvent) {
    e.preventDefault()
    setDeleteError("")
    if (!deletePassword) { setDeleteError(t.products.deleteErrPassword); return }
    try {
      setDeleteGuardando(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user?.email) throw new Error("No user")
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: deletePassword,
      })
      if (authError) { setDeleteError(t.products.deleteErrPassword); return }
      const { error } = await supabase.from("productos").delete().eq("id", eliminarProducto!.id)
      if (error) { setDeleteError(error.message); return }
      cerrarEliminar()
      await cargarProductos()
    } catch (e: any) {
      setDeleteError(e.message || "Error")
    } finally {
      setDeleteGuardando(false)
    }
  }

  // ── Reabastecer ───────────────────────────────────────────────────────────
  function abrirRestock(p: Producto) {
    setRestockProducto(p)
    setRestockCantidad("")
    setRestockError("")
  }

  function cerrarRestock() {
    setRestockProducto(null)
    setRestockCantidad("")
    setRestockError("")
  }

  async function confirmarRestock(e: React.FormEvent) {
    e.preventDefault()
    setRestockError("")
    const cantidad = parseInt(restockCantidad, 10)
    if (isNaN(cantidad) || cantidad <= 0) { setRestockError(t.products.restockInvalidQty); return }
    if (!restockProducto) return
    try {
      setRestockGuardando(true)
      const negocioId = await getNegocioId()
      const { error } = await supabase
        .from("movimientos_inventario")
        .insert([{
          producto_id: restockProducto.id,
          negocio_id: negocioId,
          tipo: "entrada",
          cantidad,
          stock_anterior: restockProducto.stock_actual,
        }])
      if (error) { setRestockError(error.message); return }
      setProductos((prev) =>
        prev.map((p) =>
          p.id === restockProducto.id
            ? { ...p, stock_actual: p.stock_actual + cantidad }
            : p
        )
      )
      cerrarRestock()
    } catch (e: any) {
      setRestockError(e.message || "Error al reabastecer")
    } finally {
      setRestockGuardando(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div>
      <div className="flex justify-between items-start mb-3">
        <div>
          <h1 className="text-lg font-bold text-[var(--txt)]">{t.products.title}</h1>
          <p className="text-[11px] text-[var(--mut)]">
            {productos.length} {t.products.registered}
          </p>
        </div>
        <Button onClick={abrirModal} className="bg-[var(--acc)] hover:bg-[#ea580c] text-white text-[11px] font-semibold px-3.5 py-1.5 h-auto">
          <Plus className="w-3 h-3 mr-1" />{t.products.newProduct}
        </Button>
      </div>

      {cargando && (
        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg p-4 text-[var(--mut)] text-sm">
          {t.products.loading}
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
                <th className="px-2 py-1.5 text-[10px] text-[var(--mut)] border-b border-[var(--bord)] text-left w-[68px]"></th>
                {[t.products.colProduct, t.products.colSku, t.products.colPrice, t.products.colCost, t.products.colMargin, t.products.colStock].map((h, i) => (
                  <th key={h} className={`px-2 py-1.5 text-[10px] text-[var(--mut)] border-b border-[var(--bord)] ${i >= 2 ? "text-right" : "text-left"}`}>
                    {h}
                  </th>
                ))}
                <th className="px-2 py-1.5 text-[10px] text-[var(--mut)] border-b border-[var(--bord)] w-8"></th>
              </tr>
            </thead>
            <tbody>
              {productos.length === 0 ? (
                <tr><td colSpan={8} className="px-2 py-6 text-center text-[var(--mut)]">{t.products.empty}</td></tr>
              ) : (
                productos.map((p) => {
                  const margin = parseFloat(calculateMargin(p.precio, p.costo))
                  return (
                    <tr key={p.id} className="border-b border-[var(--bord)] hover:bg-[var(--surf2)]">
                      {/* Thumbnail 60×60 */}
                      <td className="px-2 py-1.5">
                        {p.imagen_url ? (
                          <img
                            src={p.imagen_url}
                            alt={p.nombre}
                            onClick={() => setPreviewUrl(p.imagen_url)}
                            className="w-[60px] h-[60px] rounded object-cover border border-[var(--bord)] cursor-pointer hover:opacity-80 transition-opacity"
                          />
                        ) : (
                          <div className="w-[60px] h-[60px] rounded border border-[var(--bord)] bg-[var(--surf2)] flex items-center justify-center">
                            <ImageIcon className="w-6 h-6 text-[var(--mut)]" />
                          </div>
                        )}
                      </td>
                      <td className="px-2 py-2 text-[var(--txt)] font-medium">{p.nombre}</td>
                      <td className="px-2 py-2 text-[var(--mut)]">{p.sku}</td>
                      <td className="px-2 py-2 text-right">{formatCurrency(p.precio)}</td>
                      <td className="px-2 py-2 text-right">{formatCurrency(p.costo)}</td>
                      <td className="px-2 py-2 text-right">{margin.toFixed(1)}%</td>
                      <td className="px-2 py-2 text-center">{p.stock_actual} {p.unidad || ""}</td>
                      {/* Menú 3 puntos */}
                      <td className="px-2 py-2 text-center relative">
                        <button
                          onClick={(e) => { e.stopPropagation(); setMenuAbierto(menuAbierto === p.id ? null : p.id) }}
                          className="inline-flex items-center justify-center w-6 h-6 rounded text-[var(--mut)] hover:text-[var(--txt)] hover:bg-[var(--surf2)] transition-colors"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        {menuAbierto === p.id && (
                          <div className="absolute right-0 top-full z-30 w-44 bg-[var(--bg)] border border-[var(--bord)] rounded-lg shadow-xl py-1 text-left">
                            <button
                              onClick={() => { setMenuAbierto(null); abrirEdit(p) }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-[var(--txt)] hover:bg-[var(--surf2)] transition-colors"
                            >
                              ✏️ {t.products.menuEdit}
                            </button>
                            <button
                              onClick={() => { setMenuAbierto(null); abrirRestock(p) }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-[var(--txt)] hover:bg-[var(--surf2)] transition-colors"
                            >
                              📦 {t.products.menuRestock}
                            </button>
                            <button
                              onClick={() => { setMenuAbierto(null); abrirEliminar(p) }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-red-400 hover:bg-[rgba(239,68,68,0.1)] transition-colors"
                            >
                              🗑️ {t.products.menuDelete}
                            </button>
                          </div>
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

      {/* ── Modal: Preview imagen ────────────────────────────────────────── */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
          onClick={() => setPreviewUrl(null)}
        >
          <div className="relative max-w-sm w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <img src={previewUrl} alt="preview" className="w-full rounded-lg max-h-[70vh] object-contain" />
            <button
              onClick={() => setPreviewUrl(null)}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center text-white hover:bg-black/80"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ── Modal: Límite de Trial ───────────────────────────────────────── */}
      {modalUpgrade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={(e) => { if (e.target === e.currentTarget) setModalUpgrade(false) }}>
          <div className="bg-[var(--bg)] border border-[var(--bord)] rounded-xl shadow-2xl w-full max-w-sm mx-4 p-6 flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[rgba(249,115,22,0.1)] border border-[rgba(249,115,22,0.2)] flex items-center justify-center">
              <Plus className="w-5 h-5 text-[var(--acc)]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--txt)] mb-1">{t.products.trialLimitTitle}</h2>
              <p className="text-[12px] text-[var(--mut)] leading-relaxed">{t.products.trialLimitMsg}</p>
            </div>
            <div className="flex gap-2 w-full">
              <button
                onClick={() => setModalUpgrade(false)}
                className="flex-1 px-3 py-2 rounded-lg text-[11px] font-medium border border-[var(--bord)] text-[var(--mut)] hover:text-[var(--txt)] transition-colors"
              >
                {t.products.cancel}
              </button>
              <a
                href="/suscripcion"
                className="flex-1 px-3 py-2 rounded-lg text-[11px] font-semibold bg-[var(--acc)] hover:bg-[#ea580c] text-white text-center transition-colors"
              >
                {t.products.trialLimitBtn}
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Reabastecer ───────────────────────────────────────────── */}
      {restockProducto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={(e) => { if (e.target === e.currentTarget) cerrarRestock() }}>
          <div className="bg-[var(--bg)] border border-[var(--bord)] rounded-xl shadow-2xl w-full max-w-xs mx-4">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--bord)]">
              <h2 className="text-sm font-semibold text-[var(--txt)]">📦 {t.products.restockTitle}</h2>
              <button onClick={cerrarRestock} className="text-[var(--mut)] hover:text-[var(--txt)] transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={confirmarRestock} className="p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.restockProduct}</label>
                <div className="text-[12px] font-medium text-[var(--txt)] bg-[var(--surf)] border border-[var(--bord)] rounded-md px-3 py-2">
                  {restockProducto.nombre}
                  <span className="text-[var(--mut)] ml-1.5 font-normal">
                    ({t.products.restockCurrentStock}: {restockProducto.stock_actual})
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.restockQtyLabel}</label>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={restockCantidad}
                  onChange={(e) => setRestockCantidad(e.target.value)}
                  placeholder="0"
                  className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8"
                  autoFocus
                />
              </div>
              {restockError && <p className="text-[11px] text-red-400">{restockError}</p>}
              <div className="flex gap-2 pt-1">
                <Button type="button" onClick={cerrarRestock} variant="outline"
                  className="flex-1 text-[11px] h-8 border-[var(--bord)] text-[var(--mut)] hover:text-[var(--txt)]">
                  {t.products.cancel}
                </Button>
                <Button type="submit" disabled={restockGuardando}
                  className="flex-1 bg-[var(--acc)] hover:bg-[#ea580c] text-white text-[11px] h-8 font-semibold disabled:opacity-60">
                  {restockGuardando ? t.products.saving : t.products.save}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Editar Producto ───────────────────────────────────────── */}
      {editProducto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={(e) => { if (e.target === e.currentTarget) cerrarEdit() }}>
          <div className="bg-[var(--bg)] border border-[var(--bord)] rounded-xl shadow-2xl w-full max-w-sm mx-4">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--bord)]">
              <h2 className="text-sm font-semibold text-[var(--txt)]">{t.products.editTitle}</h2>
              <button onClick={cerrarEdit} className="text-[var(--mut)] hover:text-[var(--txt)] transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={guardarEdit} className="p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.labelName}</label>
                <Input name="nombre" value={editForm.nombre} onChange={handleEditChange}
                  className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8" autoFocus />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.labelSku}</label>
                <Input name="sku" value={editForm.sku} onChange={handleEditChange}
                  className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.labelPrice}</label>
                  <Input name="precio" type="number" min="0" step="1" value={editForm.precio} onChange={handleEditChange}
                    className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.labelCost}</label>
                  <Input name="costo" type="number" min="0" step="1" value={editForm.costo} onChange={handleEditChange}
                    className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8" />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.labelMinStock}</label>
                <Input name="stock_minimo" type="number" min="0" step="1" value={editForm.stock_minimo} onChange={handleEditChange}
                  className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8" />
              </div>
              {/* Foto */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.photoLabel}</label>
                <div className="flex items-center gap-2">
                  {(editImagePreview || editProducto.imagen_url) ? (
                    <img
                      src={editImagePreview || editProducto.imagen_url!}
                      alt="preview"
                      className="w-10 h-10 rounded object-cover border border-[var(--bord)]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded border border-[var(--bord)] bg-[var(--surf)] flex items-center justify-center">
                      <ImageIcon className="w-4 h-4 text-[var(--mut)]" />
                    </div>
                  )}
                  <label className="flex-1 cursor-pointer">
                    <div className="h-8 px-3 flex items-center rounded-md border border-[var(--bord)] bg-[var(--surf)] text-[var(--mut)] text-[11px] hover:bg-[var(--surf2)] transition-colors cursor-pointer">
                      {editImageFile ? editImageFile.name : t.products.photoSelect}
                    </div>
                    <input type="file" accept="image/*" onChange={handleEditImageChange} className="hidden" />
                  </label>
                </div>
              </div>
              {editError && <p className="text-[11px] text-red-400">{editError}</p>}
              <div className="flex gap-2 pt-1">
                <Button type="button" onClick={cerrarEdit} variant="outline"
                  className="flex-1 text-[11px] h-8 border-[var(--bord)] text-[var(--mut)] hover:text-[var(--txt)]">
                  {t.products.cancel}
                </Button>
                <Button type="submit" disabled={editGuardando}
                  className="flex-1 bg-[var(--acc)] hover:bg-[#ea580c] text-white text-[11px] h-8 font-semibold disabled:opacity-60">
                  {editGuardando ? t.products.saving : t.products.save}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Eliminar Producto ─────────────────────────────────────── */}
      {eliminarProducto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={(e) => { if (e.target === e.currentTarget) cerrarEliminar() }}>
          <div className="bg-[var(--bg)] border border-[var(--bord)] rounded-xl shadow-2xl w-full max-w-xs mx-4">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--bord)]">
              <h2 className="text-sm font-semibold text-red-400">🗑️ {t.products.deleteTitle}</h2>
              <button onClick={cerrarEliminar} className="text-[var(--mut)] hover:text-[var(--txt)] transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={confirmarEliminar} className="p-4 flex flex-col gap-3">
              <div className="text-[12px] font-medium text-[var(--txt)] bg-[var(--surf)] border border-[var(--bord)] rounded-md px-3 py-2">
                {eliminarProducto.nombre}
              </div>
              <p className="text-[11px] text-[var(--mut)]">{t.products.deleteConfirm}</p>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.deletePasswordLabel}</label>
                <Input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder={t.products.deletePasswordPlaceholder}
                  className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8"
                  autoFocus
                />
              </div>
              {deleteError && <p className="text-[11px] text-red-400">{deleteError}</p>}
              <div className="flex gap-2 pt-1">
                <Button type="button" onClick={cerrarEliminar} variant="outline"
                  className="flex-1 text-[11px] h-8 border-[var(--bord)] text-[var(--mut)] hover:text-[var(--txt)]">
                  {t.products.cancel}
                </Button>
                <Button type="submit" disabled={deleteGuardando}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white text-[11px] h-8 font-semibold disabled:opacity-60">
                  {deleteGuardando ? t.products.deleteDeleting : t.products.deleteBtn}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Nuevo Producto ────────────────────────────────────────── */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={(e) => { if (e.target === e.currentTarget) cerrarModal() }}>
          <div className="bg-[var(--bg)] border border-[var(--bord)] rounded-xl shadow-2xl w-full max-w-sm mx-4">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--bord)]">
              <h2 className="text-sm font-semibold text-[var(--txt)]">{t.products.modalTitle}</h2>
              <button onClick={cerrarModal} className="text-[var(--mut)] hover:text-[var(--txt)] transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={guardarProducto} className="p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.labelName}</label>
                <Input name="nombre" value={form.nombre} onChange={handleChange} placeholder={t.products.placeholderName}
                  className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8" autoFocus />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.labelSku}</label>
                <Input name="sku" value={form.sku} onChange={handleChange} placeholder={t.products.placeholderSku}
                  className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.labelPrice}</label>
                  <Input name="precio" type="number" min="0" step="1" value={form.precio} onChange={handleChange} placeholder="0"
                    className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.labelCost}</label>
                  <Input name="costo" type="number" min="0" step="1" value={form.costo} onChange={handleChange} placeholder="0"
                    className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8" />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.labelStock}</label>
                <Input name="stock" type="number" min="0" step="1" value={form.stock} onChange={handleChange} placeholder="0"
                  className="bg-[var(--surf)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8" />
              </div>
              {/* Foto */}
              <div className="flex flex-col gap-1">
                <label className="text-[10px] text-[var(--mut)] font-semibold uppercase tracking-wide">{t.products.photoLabel}</label>
                <div className="flex items-center gap-2">
                  {imagePreview ? (
                    <img src={imagePreview} alt="preview" className="w-10 h-10 rounded object-cover border border-[var(--bord)]" />
                  ) : (
                    <div className="w-10 h-10 rounded border border-[var(--bord)] bg-[var(--surf)] flex items-center justify-center">
                      <ImageIcon className="w-4 h-4 text-[var(--mut)]" />
                    </div>
                  )}
                  <label className="flex-1 cursor-pointer">
                    <div className="h-8 px-3 flex items-center rounded-md border border-[var(--bord)] bg-[var(--surf)] text-[var(--mut)] text-[11px] hover:bg-[var(--surf2)] transition-colors cursor-pointer">
                      {imageFile ? imageFile.name : t.products.photoSelect}
                    </div>
                    <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                  </label>
                </div>
              </div>
              {errorModal && <p className="text-[11px] text-red-400">{errorModal}</p>}
              <div className="flex gap-2 pt-1">
                <Button type="button" onClick={cerrarModal} variant="outline"
                  className="flex-1 text-[11px] h-8 border-[var(--bord)] text-[var(--mut)] hover:text-[var(--txt)]">
                  {t.products.cancel}
                </Button>
                <Button type="submit" disabled={guardando}
                  className="flex-1 bg-[var(--acc)] hover:bg-[#ea580c] text-white text-[11px] h-8 font-semibold disabled:opacity-60">
                  {guardando ? t.products.saving : t.products.save}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
