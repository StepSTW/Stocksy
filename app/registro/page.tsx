"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Package, Check, Mail } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"


export default function RegistroPage() {
  const router = useRouter()
  const [nombreNegocio, setNombreNegocio] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState("")
  const [pendingConfirmation, setPendingConfirmation] = useState(false)

  async function registrar(e: React.FormEvent) {
    e.preventDefault()
    setError("")

    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres")
      return
    }

    setCargando(true)

    try {
      // 1. Crear usuario en Supabase Auth
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      })

      if (signUpError) {
        setError(signUpError.message)
        return
      }

      const user = signUpData.user
      const session = signUpData.session

      // Confirmación de email pendiente: user existe pero sin sesión activa
      // Solución: desactiva "Confirm email" en Supabase → Authentication → Providers → Email
      if (!user || !session) {
        setPendingConfirmation(true)
        setCargando(false)
        return
      }

      // 2 + 3. Crear negocio y perfil en una sola transacción server-side
      // SECURITY DEFINER garantiza que la FK con auth.users se resuelva correctamente
      const { error: rpcError } = await supabase.rpc("complete_registration", {
        p_user_id: user.id,
        p_nombre_negocio: nombreNegocio.trim(),
      })

      if (rpcError) {
        setError("Error completando el registro: " + rpcError.message)
        return
      }

      // 4. Redirigir al dashboard
      router.replace("/dashboard")
    } catch (e: any) {
      setError(e.message || "Error inesperado")
    } finally {
      setCargando(false)
    }
  }

  // Confirmación de email pendiente
  if (pendingConfirmation) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-6">
        <div className="w-full max-w-sm text-center">
          <div className="w-14 h-14 bg-[rgba(249,115,22,0.1)] border border-[rgba(249,115,22,0.2)] rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Mail className="w-6 h-6 text-[var(--acc)]" />
          </div>
          <h2 className="text-xl font-bold text-[var(--txt)] mb-2">Revisa tu correo</h2>
          <p className="text-sm text-[var(--mut)] mb-4 leading-relaxed">
            Te enviamos un enlace de confirmación a <strong className="text-[var(--txt)]">{email}</strong>.
            Haz clic en el enlace para activar tu cuenta.
          </p>
          <p className="text-[11px] text-[var(--mut)] bg-[var(--surf)] border border-[var(--bord)] rounded-lg px-3 py-2">
            Para saltarte este paso en desarrollo, desactiva{" "}
            <strong>Confirm email</strong> en{" "}
            <strong>Supabase → Authentication → Providers → Email</strong>
          </p>
          <Link href="/login" className="inline-block mt-4 text-[var(--acc)] text-sm hover:underline">
            Ir al login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-6">
      {/* Decoración de fondo */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-[rgba(249,115,22,0.04)] blur-3xl" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[400px] h-[400px] rounded-full bg-[rgba(249,115,22,0.03)] blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center justify-center mb-8">
          <img src="/logo.png" alt="Logo" className="h-8 w-auto" />
        </div>

        <div className="bg-[var(--surf)] border border-[var(--bord)] rounded-xl p-6 shadow-xl shadow-black/20">
          <div className="mb-5">
            <h1 className="text-xl font-bold text-[var(--txt)] mb-1">
              Crea tu cuenta gratis
            </h1>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--acc)]">
              <Check className="w-3.5 h-3.5" />
              10 días de prueba · Sin tarjeta de crédito
            </div>
          </div>

          <form onSubmit={registrar} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-[var(--mut)] uppercase tracking-wide">
                Nombre del negocio
              </label>
              <input
                type="text"
                value={nombreNegocio}
                onChange={(e) => setNombreNegocio(e.target.value)}
                placeholder="Ej: Taller Los Ángeles"
                required
                className="px-3 py-2 rounded-lg border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)] text-sm placeholder:text-[var(--mut)] focus:outline-none focus:border-[var(--acc)] transition-colors"
              />
            </div>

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
                placeholder="Mínimo 6 caracteres"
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
              {cargando ? "Creando cuenta..." : "Crear cuenta gratis"}
            </button>
          </form>

          <p className="mt-4 text-center text-[12px] text-[var(--mut)]">
            ¿Ya tienes cuenta?{" "}
            <Link
              href="/login"
              className="text-[var(--acc)] hover:underline font-semibold"
            >
              Iniciar sesión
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
