import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { createClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"

const PAYPAL_API = process.env.PAYPAL_MODE === "sandbox"
  ? "https://api-m.sandbox.paypal.com"
  : "https://api-m.paypal.com"

async function getPayPalToken(): Promise<string> {
  const credentials = Buffer.from(
    `${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString("base64")

  const res = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  })
  const data = await res.json()
  return data.access_token
}

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: NextRequest) {
  try {
    const { orderID } = await req.json()
    if (!orderID) {
      return NextResponse.json({ error: "Falta orderID" }, { status: 400 })
    }

    // Verificar sesión del usuario
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          },
        },
      }
    )

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    // Capturar el pago en PayPal
    const token = await getPayPalToken()
    const captureRes = await fetch(`${PAYPAL_API}/v2/checkout/orders/${orderID}/capture`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })
    const capture = await captureRes.json()

    if (capture.status !== "COMPLETED") {
      console.error("[paypal/capture] Estado inesperado:", capture.status, capture)
      return NextResponse.json({ error: "Pago no completado" }, { status: 400 })
    }

    // Obtener negocio del usuario
    const { data: perfil } = await supabase
      .from("perfiles")
      .select("negocio_id")
      .eq("id", user.id)
      .single()

    if (!perfil?.negocio_id) {
      return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 })
    }

    // Activar suscripción en Supabase
    const { error } = await supabaseAdmin
      .from("negocios")
      .update({ suscripcion_activa: true })
      .eq("id", perfil.negocio_id)

    if (error) {
      console.error("[paypal/capture] Error Supabase:", error)
      return NextResponse.json({ error: "Error guardando suscripción" }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (err: any) {
    console.error("[paypal/capture]", err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
