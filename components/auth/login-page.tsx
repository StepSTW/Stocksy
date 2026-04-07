"use client"

import { useState } from "react"
import { supabase } from "@/lib/supabaseClient"

export function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState("")

  async function iniciarSesion(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setCargando(true)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setError(error.message)
      setCargando(false)
      return
    }

    window.location.reload()
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-[var(--surf)] border border-[var(--bord)] rounded-xl p-6">
        <h1 className="text-2xl font-bold text-[var(--txt)] mb-2">
          Iniciar sesión
        </h1>

        <p className="text-sm text-[var(--mut)] mb-6">
          Accede a tu sistema de inventario
        </p>

        <form onSubmit={iniciarSesion} className="space-y-4">
          <input
            type="email"
            placeholder="Correo"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 rounded border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)]"
          />

          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 rounded border border-[var(--bord)] bg-[var(--surf2)] text-[var(--txt)]"
          />

          {error && (
            <div className="text-red-400 text-sm">{error}</div>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-[var(--acc)] text-white py-2 rounded font-semibold"
          >
            {cargando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  )
}