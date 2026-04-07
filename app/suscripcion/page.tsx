"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle, Lock, LogOut, Package, Zap, BarChart3, Shield, Star } from "lucide-react"
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js"
import { supabase } from "@/lib/supabaseClient"

const CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID!

const beneficios = [
  { icon: Package,   text: "Productos ilimitados sin restricciones" },
  { icon: BarChart3, text: "Reportes y estadísticas en tiempo real" },
  { icon: Zap,       text: "Ventas rápidas con historial completo" },
  { icon: Shield,    text: "Datos seguros · Respaldo automático" },
]

function PayPalCheckoutButton({ amount, descripcion }: { amount: string; descripcion: string }) {
  const router = useRouter()
  const [error, setError] = useState("")
  const [procesando, setProcesando] = useState(false)

  return (
    <div>
      {error && (
        <div className="mb-3 bg-[rgba(239,68,68,0.1)] border border-[rgba(239,68,68,0.2)] rounded-lg px-3 py-2 text-red-400 text-[12px]">
          {error}
        </div>
      )}
      {procesando && (
        <div className="mb-3 text-center text-[12px] text-[var(--mut)]">
          Activando tu suscripción...
        </div>
      )}
      <PayPalButtons
        style={{ layout: "vertical", color: "blue", shape: "rect", label: "pay" }}
        createOrder={(_data, actions) => {
          return actions.order.create({
            intent: "CAPTURE",
            purchase_units: [
              {
                amount: { currency_code: "USD", value: amount },
                description: descripcion,
              },
            ],
          })
        }}
        onApprove={async (data) => {
          setError("")
          setProcesando(true)
          try {
            const res = await fetch("/api/paypal/capture", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ orderID: data.orderID }),
            })
            if (res.ok) {
              router.push("/dashboard?suscripcion=ok")
            } else {
              const d = await res.json()
              setError(d.error || "Error activando suscripción. Contacta soporte.")
              setProcesando(false)
            }
          } catch {
            setError("Error de red. Intenta de nuevo.")
            setProcesando(false)
          }
        }}
        onError={() => {
          setError("Error en el pago con PayPal. Intenta de nuevo.")
          setProcesando(false)
        }}
        onCancel={() => setProcesando(false)}
      />
    </div>
  )
}

export default function SuscripcionPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [listo, setListo] = useState(false)
  const [planSeleccionado, setPlanSeleccionado] = useState<"mensual" | "anual">("anual")

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.replace("/login"); return }
      setEmail(session.user.email ?? "")
      setListo(true)
    })
  }, [router])

  async function cerrarSesion() {
    await supabase.auth.signOut()
    router.replace("/login")
  }

  if (!listo) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
        <div className="text-sm text-[var(--mut)]">Cargando...</div>
      </div>
    )
  }

  const planActual = planSeleccionado === "anual"
    ? { amount: "2000.00", precio: "$2,000", periodo: "/ año USD", descripcion: "Stocksy — Plan anual" }
    : { amount: "200.00", precio: "$200", periodo: "/mes USD", descripcion: "Stocksy — Plan mensual" }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--txt)] flex flex-col items-center justify-center p-6">
      {/* Fondo decorativo */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] rounded-full bg-[rgba(249,115,22,0.05)] blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center mb-8">
          <img src="/logo.png" alt="Logo" className="h-8 w-auto" />
        </div>

        {/* Encabezado */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[rgba(249,115,22,0.1)] border border-[rgba(249,115,22,0.2)] mb-4">
            <Lock className="w-6 h-6 text-[var(--acc)]" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Tu prueba gratuita terminó</h1>
          <p className="text-[var(--mut)] text-sm leading-relaxed">
            {email && <><span className="text-[var(--txt)]">{email}</span><br /></>}
            Suscríbete para seguir usando Stocksy sin interrupciones.
          </p>
        </div>

        {/* Selector de plan */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          {/* Plan anual */}
          <button
            onClick={() => setPlanSeleccionado("anual")}
            className={`relative rounded-xl border p-4 text-left transition-all ${
              planSeleccionado === "anual"
                ? "border-[var(--acc)] bg-[rgba(249,115,22,0.06)]"
                : "border-[var(--bord)] bg-[var(--surf)] opacity-70"
            }`}
          >
            {/* Badge oferta */}
            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-[var(--acc)] text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap">
              <Star className="w-2.5 h-2.5" />
              Tiempo limitado
            </div>
            <div className="text-[10px] font-bold text-[var(--acc)] uppercase tracking-wider mb-1 mt-1">Anual</div>
            <div className="text-xl font-bold">$2,000</div>
            <div className="text-[10px] text-[var(--mut)]">pago único · USD</div>
            <div className="text-[10px] text-[var(--grn)] font-semibold mt-1">Ahorra $400</div>
          </button>

          {/* Plan mensual */}
          <button
            onClick={() => setPlanSeleccionado("mensual")}
            className={`rounded-xl border p-4 text-left transition-all ${
              planSeleccionado === "mensual"
                ? "border-[var(--acc)] bg-[rgba(249,115,22,0.06)]"
                : "border-[var(--bord)] bg-[var(--surf)] opacity-70"
            }`}
          >
            <div className="text-[10px] font-bold text-[var(--mut)] uppercase tracking-wider mb-1">Mensual</div>
            <div className="text-xl font-bold">$200</div>
            <div className="text-[10px] text-[var(--mut)]">/ mes · USD</div>
            <div className="text-[10px] text-[var(--mut)] mt-1">Cancela cuando quieras</div>
          </button>
        </div>

        {/* Card de pago */}
        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-xl overflow-hidden mb-4">
          <div className="bg-[rgba(249,115,22,0.08)] border-b border-[var(--bord)] px-5 py-3 flex items-center justify-between">
            <span className="text-[11px] font-bold text-[var(--acc)] uppercase tracking-wider">
              {planSeleccionado === "anual" ? "Plan anual — Oferta limitada" : "Plan mensual"}
            </span>
            <span className="text-2xl font-bold">
              {planActual.precio}
              <span className="text-[11px] font-normal text-[var(--mut)] ml-1">{planActual.periodo}</span>
            </span>
          </div>

          <div className="p-5">
            {/* Beneficios */}
            <div className="space-y-2.5 mb-6">
              {beneficios.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-md bg-[rgba(249,115,22,0.12)] flex items-center justify-center shrink-0">
                    <Icon className="w-3 h-3 text-[var(--acc)]" />
                  </div>
                  <span className="text-[13px] text-[var(--txt)]">{text}</span>
                </div>
              ))}
            </div>

            {/* Botón PayPal */}
            <PayPalScriptProvider
              options={{ clientId: CLIENT_ID || "test", currency: "USD", intent: "capture" }}
            >
              <PayPalCheckoutButton
                amount={planActual.amount}
                descripcion={planActual.descripcion}
              />
            </PayPalScriptProvider>

            <p className="text-[10px] text-[var(--mut)] text-center mt-2.5">
              Pago seguro con PayPal
            </p>
          </div>
        </div>

        {/* Datos seguros */}
        <div className="flex items-start gap-2 bg-[var(--surf)] border border-[var(--bord)] rounded-lg px-4 py-3 mb-4">
          <CheckCircle className="w-4 h-4 text-[var(--grn)] shrink-0 mt-0.5" />
          <p className="text-[11px] text-[var(--mut)] leading-relaxed">
            Tus datos, productos y ventas están guardados y disponibles en cuanto te suscribas.
          </p>
        </div>

        {/* Cerrar sesión */}
        <div className="text-center">
          <button
            onClick={cerrarSesion}
            className="inline-flex items-center gap-1.5 text-[var(--mut)] hover:text-[var(--txt)] text-[12px] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  )
}
