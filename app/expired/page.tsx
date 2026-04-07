"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Package, Lock, LogOut } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"

export default function ExpiredPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace("/login")
        return
      }
      setEmail(session.user.email ?? "")
    })
  }, [router])

  async function cerrarSesion() {
    await supabase.auth.signOut()
    router.replace("/login")
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--txt)] flex flex-col items-center justify-center p-6">
      {/* Decoración */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[rgba(239,68,68,0.03)] blur-3xl" />
      </div>

      <div className="relative flex flex-col items-center text-center max-w-md">
        {/* Icono */}
        <div className="w-16 h-16 bg-[rgba(239,68,68,0.1)] border border-[rgba(239,68,68,0.2)] rounded-2xl flex items-center justify-center mb-6">
          <Lock className="w-7 h-7 text-[var(--red)]" />
        </div>

        {/* Logo */}
        <div className="flex items-center justify-center mb-6">
          <img src="/logo.png" alt="Logo" className="h-8 w-auto" />
        </div>

        <h1 className="text-2xl font-bold mb-3">
          Tu prueba gratuita terminó
        </h1>

        <p className="text-[var(--mut)] text-sm leading-relaxed mb-2">
          Los 10 días de prueba de tu cuenta{email ? ` (${email})` : ""} han vencido.
          Para seguir usando Stocksy, suscríbete a un plan.
        </p>

        <p className="text-[var(--mut)] text-[12px] mb-8">
          Tus datos están seguros y disponibles al reactivar.
        </p>

        {/* CTA principal */}
        <div className="w-full bg-[var(--surf)] border border-[var(--bord)] rounded-xl p-5 mb-4">
          <div className="text-[10px] font-semibold text-[var(--acc)] uppercase tracking-wider mb-2">
            Plan mensual
          </div>
          <div className="text-3xl font-bold mb-1">
            $200<span className="text-base font-normal text-[var(--mut)]">/mes USD</span>
          </div>
          <p className="text-[var(--mut)] text-[12px] mb-4">
            Acceso completo · Sin límite de productos · Soporte incluido
          </p>
          <Link
            href="/suscripcion"
            className="block w-full bg-[var(--acc)] hover:opacity-90 text-white py-2.5 rounded-lg font-semibold text-sm text-center transition-opacity"
          >
            Suscribirse con PayPal
          </Link>
          <p className="text-[10px] text-[var(--mut)] mt-2 text-center">
            Pago seguro con PayPal · Cancela en cualquier momento
          </p>
        </div>

        <button
          onClick={cerrarSesion}
          className="flex items-center gap-2 text-[var(--mut)] hover:text-[var(--txt)] text-[12px] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}
