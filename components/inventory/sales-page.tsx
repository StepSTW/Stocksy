"use client"

import { useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { getNegocioId } from "@/lib/auth"
import { useLanguage } from "@/context/LanguageContext"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ShoppingCart, X, Check } from "lucide-react"

interface SalesPageProps {
  showToast: () => void
}

type Producto = {
  id: string
  nombre: string
  sku: string
  precio: number
  costo: number
  stock_actual: number
  unidad: string | null
}

type CartItem = {
  id: string
  name: string
  sku: string
  price: number
  cost: number
  qty: number
  max: number
  unit: string
}

type Vendedor = {
  id: string
  nombre: string
}

export function SalesPage({ showToast }: SalesPageProps) {
  const { t, formatCurrency } = useLanguage()
  const [searchTerm, setSearchTerm] = useState("")
  const [productos, setProductos] = useState<Producto[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [origen, setOrigen] = useState("organico")
  const [cargando, setCargando] = useState(true)
  const [guardandoVenta, setGuardandoVenta] = useState(false)
  const [error, setError] = useState("")
  const [vendedores, setVendedores] = useState<Vendedor[]>([])
  const [vendedorId, setVendedorId] = useState("")

  async function cargarProductos() {
    setCargando(true)
    setError("")
    let negocioId: string
    try {
      negocioId = await getNegocioId()
    } catch (e: any) {
      setError(e.message)
      setCargando(false)
      return
    }
    const [{ data: productosData, error: pErr }, { data: vendedoresData }] = await Promise.all([
      supabase
        .from("productos")
        .select("id, nombre, sku, precio, costo, stock_actual, unidad")
        .eq("negocio_id", negocioId)
        .order("nombre", { ascending: true }),
      supabase
        .from("vendedores")
        .select("id, nombre")
        .eq("negocio_id", negocioId)
        .eq("activo", true)
        .order("nombre", { ascending: true }),
    ])
    if (pErr) { setError(pErr.message); setCargando(false); return }
    setProductos(productosData || [])
    setVendedores(vendedoresData || [])
    setCargando(false)
  }

  useEffect(() => { cargarProductos() }, [])

  const filteredProducts = useMemo(() => {
    return productos.filter(
      (p) => p.stock_actual > 0 &&
        (p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.sku.toLowerCase().includes(searchTerm.toLowerCase()))
    )
  }, [productos, searchTerm])

  const addToCart = (product: Producto) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        if (existing.qty < product.stock_actual) {
          return prev.map((item) => item.id === product.id ? { ...item, qty: item.qty + 1 } : item)
        }
        return prev
      }
      return [...prev, {
        id: product.id, name: product.nombre, sku: product.sku,
        price: Number(product.precio || 0), cost: Number(product.costo || 0),
        qty: 1, max: Number(product.stock_actual || 0), unit: product.unidad || "unidad",
      }]
    })
  }

  const removeFromCart = (id: string) => setCart((prev) => prev.filter((item) => item.id !== id))

  const subtotal = cart.reduce((sum, item) => sum + item.qty * item.price, 0)
  const profit = cart.reduce((sum, item) => sum + item.qty * (item.price - item.cost), 0)

  const confirmSale = async () => {
    if (cart.length === 0) return
    try {
      setGuardandoVenta(true)
      const negocioId = await getNegocioId()
      const { data: { user } } = await supabase.auth.getUser()
      const usuarioId = user?.id ?? null

      const vendedorSeleccionado = vendedores.find((v) => v.id === vendedorId)

      const { data: venta, error: ventaError } = await supabase
        .from("ventas")
        .insert([{
          negocio_id: negocioId,
          usuario_id: usuarioId,
          estado: "borrador",
          descuento: 0,
          origen,
          vendedor_id: vendedorId || null,
          vendedor_nombre: vendedorSeleccionado?.nombre || null,
        }])
        .select().single()
      if (ventaError || !venta) throw new Error(ventaError?.message || "No se pudo crear la venta")

      const detalles = cart.map((item) => ({
        venta_id: venta.id, producto_id: item.id, producto_nombre: item.name,
        producto_sku: item.sku, cantidad: item.qty, precio_unitario: item.price, costo_unitario: item.cost,
      }))
      const { error: detalleError } = await supabase.from("detalle_ventas").insert(detalles)
      if (detalleError) throw new Error(detalleError.message)

      const { error: completarError } = await supabase.from("ventas").update({ estado: "completada" }).eq("id", venta.id)
      if (completarError) throw new Error(completarError.message)

      setCart([])
      setOrigen("organico")
      setVendedorId("")
      await cargarProductos()
      showToast()
    } catch (e: any) {
      console.error(e)
      alert("Error al guardar la venta: " + e.message)
    } finally {
      setGuardandoVenta(false)
    }
  }

  return (
    <div>
      <div className="mb-3">
        <h1 className="text-lg font-bold text-[var(--txt)]">{t.sales.title}</h1>
        <p className="text-[11px] text-[var(--mut)]">{t.sales.subtitle}</p>
      </div>

      <div className="grid grid-cols-[1fr_220px] gap-3 h-[420px]">
        <div className="flex flex-col gap-2">
          <Input type="text" placeholder={t.sales.searchPlaceholder} value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-[var(--surf2)] border-[var(--bord)] text-[var(--txt)] text-[11px] h-8 focus:border-[var(--acc)] focus:ring-[var(--acc)]" />

          <div className="flex-1 overflow-auto border border-[var(--bord)] rounded-lg">
            {cargando ? (
              <div className="p-4 text-center text-[var(--mut)] text-[11px]">{t.sales.loading}</div>
            ) : error ? (
              <div className="p-4 text-center text-red-400 text-[11px]">{error}</div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-4 text-center text-[var(--mut)] text-[11px]">{t.sales.noResults}</div>
            ) : (
              filteredProducts.map((p) => (
                <div key={p.id} onClick={() => addToCart(p)}
                  className="flex justify-between items-center px-2.5 py-2 border-b border-[var(--bord)] cursor-pointer transition-colors hover:bg-[var(--surf2)] last:border-b-0">
                  <div>
                    <div className="text-[11px] font-medium text-[var(--txt)]">{p.nombre}</div>
                    <div className="text-[10px] text-[var(--mut)]">{t.sales.stock}: {p.stock_actual} {p.unidad || "unidad"}</div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <span className="font-mono text-[11px] font-bold text-[var(--acc)]">{formatCurrency(p.precio)}</span>
                    <button type="button"
                      className="bg-[rgba(249,115,22,0.15)] text-[var(--acc)] border-none rounded px-2 py-0.5 text-[10px] cursor-pointer font-semibold hover:bg-[rgba(249,115,22,0.25)] transition-colors">
                      {t.sales.addBtn}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-lg flex flex-col">
          <div className="px-3 py-2.5 border-b border-[var(--bord)] text-[11px] font-semibold flex items-center gap-1.5 text-[var(--txt)]">
            <ShoppingCart className="w-3.5 h-3.5" />
            {t.sales.cartTitle}
            <span className="text-[var(--mut)] font-normal">{cart.length} {t.sales.cartItems}</span>
          </div>

          <div className="flex-1 overflow-auto p-2">
            {cart.length === 0 ? (
              <div className="py-5 text-center text-[var(--mut)] text-[11px]">{t.sales.cartEmpty}</div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="flex justify-between items-center py-1.5 border-b border-[var(--bord)] last:border-b-0">
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-medium truncate max-w-[110px] text-[var(--txt)]">{item.name}</div>
                    <div className="text-[10px] text-[var(--mut)]">{item.qty} × {formatCurrency(item.price)}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] font-semibold text-[var(--txt)]">{formatCurrency(item.qty * item.price)}</span>
                    <button type="button" onClick={() => removeFromCart(item.id)}
                      className="cursor-pointer text-[var(--red)] text-[11px] px-1 py-0.5 rounded bg-[rgba(239,68,68,0.1)] hover:bg-[rgba(239,68,68,0.2)] transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-3 py-2.5 border-t border-[var(--bord)]">
            <div className="flex justify-between mb-1 text-[10px]">
              <span className="text-[var(--mut)]">{t.sales.subtotal}</span>
              <span className="font-mono text-[var(--txt)]">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between mb-1 text-[10px]">
              <span className="font-semibold text-[var(--txt)]">{t.sales.total}</span>
              <span className="text-base font-bold font-mono text-[var(--acc)]">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between mb-2 text-[10px]">
              <span className="text-[var(--mut)]">{t.sales.profit}</span>
              <span className="font-mono text-[var(--grn)]">{formatCurrency(profit)}</span>
            </div>

            {/* Vendedor */}
            {vendedores.length > 0 && (
              <div className="mb-2">
                <label className="block text-[10px] text-[var(--mut)] mb-1 font-semibold uppercase tracking-wide">
                  ¿Quién realizó esta venta?
                </label>
                <select
                  value={vendedorId}
                  onChange={(e) => setVendedorId(e.target.value)}
                  className="w-full h-7 px-2 rounded-md border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)] text-[10px] focus:outline-none focus:border-[var(--acc)]"
                >
                  <option value="">Sin asignar</option>
                  {vendedores.map((v) => (
                    <option key={v.id} value={v.id}>{v.nombre}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Origen del cliente */}
            <div className="mb-2">
              <label className="block text-[10px] text-[var(--mut)] mb-1 font-semibold uppercase tracking-wide">
                {t.salesOrigin.label}
              </label>
              <select
                value={origen}
                onChange={(e) => setOrigen(e.target.value)}
                className="w-full h-7 px-2 rounded-md border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)] text-[10px] focus:outline-none focus:border-[var(--acc)]"
              >
                <option value="organico">{(t.origins as Record<string,string>).organico}</option>
                <option value="redes_sociales">{(t.origins as Record<string,string>).redes_sociales}</option>
                <option value="whatsapp">{(t.origins as Record<string,string>).whatsapp}</option>
                <option value="referido">{(t.origins as Record<string,string>).referido}</option>
                <option value="otro">{(t.origins as Record<string,string>).otro}</option>
              </select>
            </div>

            <Button onClick={confirmSale} disabled={guardandoVenta}
              className="w-full bg-[var(--acc)] hover:bg-[#ea580c] text-white text-[11px] font-semibold py-1.5 h-auto disabled:opacity-60">
              <Check className="w-3 h-3 mr-1" />
              {guardandoVenta ? t.sales.saving : t.sales.confirm}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
