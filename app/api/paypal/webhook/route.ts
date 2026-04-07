import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const PAYPAL_API = process.env.PAYPAL_MODE === "sandbox"
  ? "https://api-m.sandbox.paypal.com"
  : "https://api-m.paypal.com"

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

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

async function verifyWebhook(req: NextRequest, body: string): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID
  if (!webhookId) return true // En desarrollo sin webhook ID configurado, dejar pasar

  try {
    const token = await getPayPalToken()
    const res = await fetch(`${PAYPAL_API}/v1/notifications/verify-webhook-signature`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_algo: req.headers.get("paypal-auth-algo"),
        cert_url: req.headers.get("paypal-cert-url"),
        transmission_id: req.headers.get("paypal-transmission-id"),
        transmission_sig: req.headers.get("paypal-transmission-sig"),
        transmission_time: req.headers.get("paypal-transmission-time"),
        webhook_id: webhookId,
        webhook_event: JSON.parse(body),
      }),
    })
    const data = await res.json()
    return data.verification_status === "SUCCESS"
  } catch (err) {
    console.error("[paypal/webhook] Error verificando firma:", err)
    return false
  }
}

export async function POST(req: NextRequest) {
  const body = await req.text()

  const isValid = await verifyWebhook(req, body)
  if (!isValid) {
    return NextResponse.json({ error: "Firma inválida" }, { status: 400 })
  }

  let event: any
  try {
    event = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: "Body inválido" }, { status: 400 })
  }

  const subscriptionId: string | undefined = event.resource?.id

  switch (event.event_type) {
    case "BILLING.SUBSCRIPTION.ACTIVATED":
    case "BILLING.SUBSCRIPTION.UPDATED": {
      if (subscriptionId) {
        await supabaseAdmin
          .from("negocios")
          .update({ suscripcion_activa: true })
          .eq("paypal_subscription_id", subscriptionId)
      }
      break
    }

    case "BILLING.SUBSCRIPTION.CANCELLED":
    case "BILLING.SUBSCRIPTION.SUSPENDED":
    case "BILLING.SUBSCRIPTION.EXPIRED": {
      if (subscriptionId) {
        await supabaseAdmin
          .from("negocios")
          .update({ suscripcion_activa: false })
          .eq("paypal_subscription_id", subscriptionId)
      }
      break
    }

    case "PAYMENT.SALE.COMPLETED": {
      // Pago recurrente exitoso — asegurarse de que sigue activa
      const billingAgreementId: string | undefined = event.resource?.billing_agreement_id
      if (billingAgreementId) {
        await supabaseAdmin
          .from("negocios")
          .update({ suscripcion_activa: true })
          .eq("paypal_subscription_id", billingAgreementId)
      }
      break
    }

    default:
      break
  }

  return NextResponse.json({ received: true })
}
