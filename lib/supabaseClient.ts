import { createBrowserClient } from "@supabase/ssr"

// createBrowserClient guarda la sesión en cookies además de localStorage,
// lo que permite que middleware.ts pueda leer el token en el servidor.
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
