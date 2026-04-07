import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value))
          res = NextResponse.next({ request: req })
          cookiesToSet.forEach(({ name, value, options }) =>
            res.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Solo lee el JWT de la cookie — sin queries a la base de datos
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const pathname = req.nextUrl.pathname

  // /dashboard requiere sesión activa
  if (pathname.startsWith("/dashboard") && !session) {
    return NextResponse.redirect(new URL("/login", req.url))
  }

  // /expired y /suscripcion requieren sesión activa
  if ((pathname === "/expired" || pathname === "/suscripcion") && !session) {
    return NextResponse.redirect(new URL("/login", req.url))
  }

  // /login y /registro redirigen al dashboard si ya hay sesión
  if ((pathname === "/login" || pathname === "/registro") && session) {
    return NextResponse.redirect(new URL("/dashboard", req.url))
  }

  return res
}

export const config = {
  // La landing "/" no está en el matcher → siempre pública, sin verificación
  matcher: ["/dashboard/:path*", "/login", "/registro", "/expired", "/suscripcion"],
}
