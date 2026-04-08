"use client"

import { Suspense, useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { supabase } from "@/lib/supabaseClient"
import { getNegocioId } from "@/lib/auth"
import { useLanguage } from "@/context/LanguageContext"
import { Dashboard } from "@/components/inventory/dashboard"
import { ProductsPage } from "@/components/inventory/products-page"
import { SalesPage } from "@/components/inventory/sales-page"
import { SalesList } from "@/components/inventory/sales-list"
import { VendedoresPage } from "@/components/inventory/vendedores-page"

type View = "dashboard" | "productos" | "ventas" | "historial" | "vendedores"

function DashboardContent() {
  const router = useRouter()
  const params = useSearchParams()
  const { lang, setLang, currency, setCurrency, t } = useLanguage()
  const [view, setView] = useState<View>("dashboard")
  const [showToast, setShowToast] = useState(false)
  const [loading, setLoading] = useState(true)
  const [userEmail, setUserEmail] = useState("")
  const [daysLeft, setDaysLeft] = useState<number | null>(null)
  const [suscripcionActiva, setSuscripcionActiva] = useState(false)
  const [langOpen, setLangOpen] = useState(false)
  const [currencyOpen, setCurrencyOpen] = useState(false)
  const langRef = useRef<HTMLDivElement>(null)
  const currencyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false)
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) setCurrencyOpen(false)
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleShowToast = () => {
    setShowToast(true)
    setTimeout(() => setShowToast(false), 2500)
  }

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.replace("/login"); return }
      setUserEmail(session.user.email ?? "")
      try {
        const negocioId = await getNegocioId()
        const { data: negocio } = await supabase
          .from("negocios")
          .select("trial_start, suscripcion_activa")
          .eq("id", negocioId)
          .single()

        const activa = negocio?.suscripcion_activa === true
        setSuscripcionActiva(activa)

        if (negocio?.trial_start && !activa) {
          const diffDays = (Date.now() - new Date(negocio.trial_start).getTime()) / 86_400_000
          if (diffDays > 3) {
            router.replace("/suscripcion")
            return
          }
          setDaysLeft(Math.max(0, Math.ceil(3 - diffDays)))
        }
      } catch { /* si falla el trial check, dejar pasar */ }
      setLoading(false)
    }
    init()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) router.replace("/login")
    })
    return () => subscription.unsubscribe()
  }, [router])

  // Mostrar toast si viene del éxito de Stripe
  useEffect(() => {
    if (params.get("suscripcion") === "ok") {
      setSuscripcionActiva(true)
      setDaysLeft(null)
    }
  }, [params])

  async function cerrarSesion() {
    await supabase.auth.signOut()
    router.replace("/login")
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--txt)] flex items-center justify-center">
        <div className="text-sm text-[var(--mut)]">{t.dashboard.loading}</div>
      </div>
    )
  }

  const navLabels: Record<View, string> = {
    dashboard: t.nav.dashboard,
    productos: t.nav.products,
    ventas: t.nav.sales,
    historial: t.nav.history,
    vendedores: t.nav.vendedores,
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--txt)] p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <img src="/logo.png" alt="Logo" className="h-8 w-auto" />
            <p className="text-xs text-[var(--mut)] mt-0.5">
              {t.nav.user}: {userEmail}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Dropdown idioma */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => { setLangOpen((o) => !o); setCurrencyOpen(false) }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[var(--surf)] border border-[var(--bord)] text-[var(--txt)] hover:bg-[var(--surf2)] transition-colors"
              >
                {lang === "es" ? "🇪🇸" : "🇺🇸"} {lang === "es" ? "Español" : "English"}
                <span className="text-[var(--mut)] text-[10px]">▾</span>
              </button>
              {langOpen && (
                <div className="absolute right-0 top-full mt-1 z-40 w-36 bg-[var(--bg)] border border-[var(--bord)] rounded-lg shadow-xl py-1">
                  <button
                    onClick={() => { setLang("es"); setLangOpen(false) }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-[11px] hover:bg-[var(--surf2)] transition-colors ${lang === "es" ? "text-[var(--acc)] font-semibold" : "text-[var(--txt)]"}`}
                  >
                    🇪🇸 Español
                  </button>
                  <button
                    onClick={() => { setLang("en"); setLangOpen(false) }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-[11px] hover:bg-[var(--surf2)] transition-colors ${lang === "en" ? "text-[var(--acc)] font-semibold" : "text-[var(--txt)]"}`}
                  >
                    🇺🇸 English
                  </button>
                </div>
              )}
            </div>

            {/* Dropdown moneda */}
            <div className="relative" ref={currencyRef}>
              <button
                onClick={() => { setCurrencyOpen((o) => !o); setLangOpen(false) }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[var(--surf)] border border-[var(--bord)] text-[var(--txt)] hover:bg-[var(--surf2)] transition-colors"
              >
                {currency === "CRC" ? "₡ CRC" : currency === "USD" ? "$ USD" : "€ EUR"}
                <span className="text-[var(--mut)] text-[10px]">▾</span>
              </button>
              {currencyOpen && (
                <div className="absolute right-0 top-full mt-1 z-40 w-44 bg-[var(--bg)] border border-[var(--bord)] rounded-lg shadow-xl py-1">
                  <button
                    onClick={() => { setCurrency("USD"); setCurrencyOpen(false) }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-[11px] hover:bg-[var(--surf2)] transition-colors ${currency === "USD" ? "text-[var(--acc)] font-semibold" : "text-[var(--txt)]"}`}
                  >
                    💵 USD — Dólar
                  </button>
                  <button
                    onClick={() => { setCurrency("CRC"); setCurrencyOpen(false) }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-[11px] hover:bg-[var(--surf2)] transition-colors ${currency === "CRC" ? "text-[var(--acc)] font-semibold" : "text-[var(--txt)]"}`}
                  >
                    ₡ CRC — Colón
                  </button>
                  <button
                    onClick={() => { setCurrency("EUR"); setCurrencyOpen(false) }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-[11px] hover:bg-[var(--surf2)] transition-colors ${currency === "EUR" ? "text-[var(--acc)] font-semibold" : "text-[var(--txt)]"}`}
                  >
                    € EUR — Euro
                  </button>
                </div>
              )}
            </div>

            {/* Cerrar sesión */}
            <button
              onClick={cerrarSesion}
              className="px-3 py-1.5 rounded-lg text-[11px] font-medium bg-[var(--surf)] border border-[var(--bord)] text-[var(--txt)] hover:bg-[var(--surf2)]"
            >
              {t.nav.logout}
            </button>
          </div>
        </div>

        {/* Banner de trial — solo si no tiene suscripción y quedan días */}
        {!suscripcionActiva && daysLeft !== null && (
          <div className={`mb-4 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-[12px] font-medium flex-wrap ${
            daysLeft <= 1
              ? "border-red-500/30 bg-[rgba(239,68,68,0.08)] text-red-400"
              : daysLeft <= 2
              ? "border-yellow-500/30 bg-[rgba(234,179,8,0.08)] text-yellow-400"
              : "border-[var(--acc)]/30 bg-[rgba(249,115,22,0.08)] text-[var(--acc)]"
          }`}>
            <div className="flex flex-col gap-0.5">
              <span>
                {daysLeft === 0
                  ? "Tu prueba gratuita termina hoy (3 días total)."
                  : daysLeft === 1
                  ? "Te queda 1 día de prueba gratuita (3 días total)."
                  : `Te quedan ${daysLeft} días de prueba gratuita (3 días total).`}
              </span>
              <span className="text-[11px] opacity-80">Límite: 10 productos en versión de prueba.</span>
            </div>
            <Link
              href="/suscripcion"
              className="shrink-0 bg-[var(--acc)] hover:bg-[#ea580c] text-white px-3 py-1 rounded-md text-[11px] font-semibold transition-colors"
            >
              Suscríbete para acceso ilimitado →
            </Link>
          </div>
        )}

        {/* Toast de suscripción exitosa */}
        {params.get("suscripcion") === "ok" && (
          <div className="mb-4 rounded-lg border border-green-500/30 bg-green-500/10 text-green-400 px-4 py-3 text-sm font-medium">
            ¡Suscripción activada! Bienvenido al plan mensual de Stocksy.
          </div>
        )}

        {/* Navegación */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {(["dashboard", "productos", "ventas", "historial", "vendedores"] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                view === v
                  ? "bg-[var(--acc)] text-white"
                  : "bg-[var(--surf)] border border-[var(--bord)] text-[var(--txt)]"
              }`}
            >
              {navLabels[v]}
            </button>
          ))}
        </div>

        {/* Toast de venta */}
        {showToast && (
          <div className="mb-4 rounded-lg border border-green-500/30 bg-green-500/10 text-green-400 px-4 py-3 text-sm font-medium">
            {t.nav.saleToast}
          </div>
        )}

        {/* Vistas */}
        <div>
          {view === "dashboard" && <Dashboard />}
          {view === "productos" && (
            <ProductsPage
              suscripcionActiva={suscripcionActiva}
              trialActivo={!suscripcionActiva && daysLeft !== null}
            />
          )}
          {view === "vendedores" && <VendedoresPage />}
          {view === "ventas" && <SalesPage showToast={handleShowToast} />}
          {view === "historial" && <SalesList />}
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg)] text-[var(--txt)] flex items-center justify-center"><div className="text-sm text-[var(--mut)]">Cargando...</div></div>}>
      <DashboardContent />
    </Suspense>
  )
}
