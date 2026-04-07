import { supabase } from "@/lib/supabaseClient"

export async function getNegocioId(): Promise<string> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    throw new Error("Usuario no autenticado")
  }

  const { data, error } = await supabase
    .from("perfiles")
    .select("negocio_id")
    .eq("id", user.id)
    .single()

  if (error) {
    throw new Error("Error leyendo perfil: " + error.message)
  }

  if (!data?.negocio_id) {
    throw new Error("El usuario no tiene negocio_id asignado")
  }

  return data.negocio_id
}

export async function getNombreNegocio(): Promise<string> {
  const negocioId = await getNegocioId()
  const { data } = await supabase
    .from("negocios")
    .select("nombre")
    .eq("id", negocioId)
    .single()
  return data?.nombre || "Mi Negocio"
}