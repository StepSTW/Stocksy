"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Package } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"


export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState("")

  async function iniciarSesion(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setCargando(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError(
        error.message === "Invalid login credentials"
          ? "Correo o contraseña incorrectos"
          : error.message
      )
      setCargando(false)
      return
    }

    router.replace("/dashboard")
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-6">
      {/* Decoración de fondo */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-[rgba(249,115,22,0.04)] blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] rounded-full bg-[rgba(249,115,22,0.03)] blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center justify-center mb-8">
          <img src="/logo.png" alt="Logo" className="h-8 w-auto" />
        </div>

        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-xl p-6 shadow-xl shadow-black/20">
          <h1 className="text-xl font-bold text-[var(--txt)] mb-1">
            Bienvenido de vuelta
          </h1>
          <p className="text-[12px] text-[var(--mut)] mb-6">
            Ingresa a tu sistema de inventario
          </p>

          <form onSubmit={iniciarSesion} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-[var(--mut)] uppercase tracking-wide">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                required
                className="px-3 py-2 rounded-lg border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)] text-sm placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--acc)] transition-colors"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-[var(--mut)] uppercase tracking-wide">
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="px-3 py-2 rounded-lg border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)] text-sm placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--acc)] transition-colors"
              />
            </div>

            {error && (
              <div className="bg-[rgba(239,68,68,0.1)] border border-[rgba(239,68,68,0.2)] rounded-lg px-3 py-2 text-red-400 text-[12px]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="mt-1 w-full bg-[var(--acc)] hover:bg-[#ea580c] disabled:opacity-60 text-white py-2.5 rounded-lg font-semibold text-sm transition-colors"
            >
              {cargando ? "Entrando..." : "Iniciar sesión"}
            </button>
          </form>

          <p className="mt-4 text-center text-[12px] text-[var(--mut)]">
            ¿No tienes cuenta?{" "}
            <Link
              href="/registro"
              className="text-[var(--acc)] hover:underline font-semibold"
            >
              Crear cuenta gratis
            </Link>
          </p>
        </div>

        <p className="mt-4 text-center text-[11px] text-[var(--mut)]">
          <Link href="/" className="hover:text-[var(--txt)] transition-colors">
            ← Volver al inicio
          </Link>
        </p>
      </div>
    </div>
  )
}
