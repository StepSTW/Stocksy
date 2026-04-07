-- ============================================================
-- SCHEMA + RLS POLICIES — SaaS Inventario Multi-Tenant
-- Ejecutar en Supabase SQL Editor (en orden)
-- ============================================================

-- ============================================================
-- TABLA: negocios
-- ============================================================
CREATE TABLE IF NOT EXISTS public.negocios (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre      text NOT NULL,
  trial_start timestamptz NOT NULL DEFAULT now(),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Agregar trial_start si la tabla ya existía sin esa columna
ALTER TABLE public.negocios
  ADD COLUMN IF NOT EXISTS trial_start timestamptz NOT NULL DEFAULT now();

-- RLS para negocios
ALTER TABLE public.negocios ENABLE ROW LEVEL SECURITY;

-- Cualquier usuario autenticado puede crear su negocio (registro)
DROP POLICY IF EXISTS "negocios: crear negocio" ON public.negocios;
CREATE POLICY "negocios: crear negocio"
  ON public.negocios
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Solo el dueño (via perfil) puede ver y actualizar su negocio
DROP POLICY IF EXISTS "negocios: ver propio" ON public.negocios;
CREATE POLICY "negocios: ver propio"
  ON public.negocios
  FOR SELECT
  USING (id = get_my_negocio_id());

DROP POLICY IF EXISTS "negocios: actualizar propio" ON public.negocios;
CREATE POLICY "negocios: actualizar propio"
  ON public.negocios
  FOR UPDATE
  USING (id = get_my_negocio_id())
  WITH CHECK (id = get_my_negocio_id());

-- ============================================================
-- TABLA: perfiles (verificar que existe con columnas correctas)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.perfiles (
  id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  negocio_id  uuid REFERENCES public.negocios(id) ON DELETE CASCADE,
  rol         text NOT NULL DEFAULT 'admin',
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- FUNCIÓN HELPER: obtiene el negocio_id del usuario autenticado
-- (evita N+1 queries en cada policy)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_my_negocio_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT negocio_id
  FROM public.perfiles
  WHERE id = auth.uid()
  LIMIT 1;
$$;


-- ============================================================
-- TABLA: perfiles
-- Un usuario solo puede leer/actualizar su propio perfil
-- ============================================================
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "perfiles: usuario ve su propio perfil" ON public.perfiles;
CREATE POLICY "perfiles: usuario ve su propio perfil"
  ON public.perfiles
  FOR SELECT
  USING (id = auth.uid());

DROP POLICY IF EXISTS "perfiles: usuario actualiza su propio perfil" ON public.perfiles;
CREATE POLICY "perfiles: usuario actualiza su propio perfil"
  ON public.perfiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Permite al trigger/función de registro crear el perfil inicial
DROP POLICY IF EXISTS "perfiles: service role puede insertar" ON public.perfiles;
CREATE POLICY "perfiles: service role puede insertar"
  ON public.perfiles
  FOR INSERT
  WITH CHECK (id = auth.uid());


-- ============================================================
-- TABLA: productos
-- Solo el negocio propietario puede CRUD
-- ============================================================
ALTER TABLE public.productos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "productos: select propio negocio" ON public.productos;
CREATE POLICY "productos: select propio negocio"
  ON public.productos
  FOR SELECT
  USING (negocio_id = get_my_negocio_id());

DROP POLICY IF EXISTS "productos: insert propio negocio" ON public.productos;
CREATE POLICY "productos: insert propio negocio"
  ON public.productos
  FOR INSERT
  WITH CHECK (negocio_id = get_my_negocio_id());

DROP POLICY IF EXISTS "productos: update propio negocio" ON public.productos;
CREATE POLICY "productos: update propio negocio"
  ON public.productos
  FOR UPDATE
  USING (negocio_id = get_my_negocio_id())
  WITH CHECK (negocio_id = get_my_negocio_id());

DROP POLICY IF EXISTS "productos: delete propio negocio" ON public.productos;
CREATE POLICY "productos: delete propio negocio"
  ON public.productos
  FOR DELETE
  USING (negocio_id = get_my_negocio_id());


-- ============================================================
-- TABLA: ventas
-- Solo el negocio propietario puede CRUD
-- ============================================================
ALTER TABLE public.ventas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ventas: select propio negocio" ON public.ventas;
CREATE POLICY "ventas: select propio negocio"
  ON public.ventas
  FOR SELECT
  USING (negocio_id = get_my_negocio_id());

DROP POLICY IF EXISTS "ventas: insert propio negocio" ON public.ventas;
CREATE POLICY "ventas: insert propio negocio"
  ON public.ventas
  FOR INSERT
  WITH CHECK (negocio_id = get_my_negocio_id());

DROP POLICY IF EXISTS "ventas: update propio negocio" ON public.ventas;
CREATE POLICY "ventas: update propio negocio"
  ON public.ventas
  FOR UPDATE
  USING (negocio_id = get_my_negocio_id())
  WITH CHECK (negocio_id = get_my_negocio_id());

DROP POLICY IF EXISTS "ventas: delete propio negocio" ON public.ventas;
CREATE POLICY "ventas: delete propio negocio"
  ON public.ventas
  FOR DELETE
  USING (negocio_id = get_my_negocio_id());


-- ============================================================
-- TABLA: detalle_ventas
-- Acceso vía la venta padre (mismo negocio)
-- ============================================================
ALTER TABLE public.detalle_ventas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "detalle_ventas: select via venta propia" ON public.detalle_ventas;
CREATE POLICY "detalle_ventas: select via venta propia"
  ON public.detalle_ventas
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.ventas v
      WHERE v.id = detalle_ventas.venta_id
        AND v.negocio_id = get_my_negocio_id()
    )
  );

DROP POLICY IF EXISTS "detalle_ventas: insert via venta propia" ON public.detalle_ventas;
CREATE POLICY "detalle_ventas: insert via venta propia"
  ON public.detalle_ventas
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.ventas v
      WHERE v.id = detalle_ventas.venta_id
        AND v.negocio_id = get_my_negocio_id()
    )
  );

DROP POLICY IF EXISTS "detalle_ventas: update via venta propia" ON public.detalle_ventas;
CREATE POLICY "detalle_ventas: update via venta propia"
  ON public.detalle_ventas
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.ventas v
      WHERE v.id = detalle_ventas.venta_id
        AND v.negocio_id = get_my_negocio_id()
    )
  );

DROP POLICY IF EXISTS "detalle_ventas: delete via venta propia" ON public.detalle_ventas;
CREATE POLICY "detalle_ventas: delete via venta propia"
  ON public.detalle_ventas
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.ventas v
      WHERE v.id = detalle_ventas.venta_id
        AND v.negocio_id = get_my_negocio_id()
    )
  );


-- ============================================================
-- TABLA: negocios (si existe)
-- Un usuario solo puede ver su propio negocio
-- ============================================================
-- Descomenta si tienes tabla "negocios":
-- ALTER TABLE public.negocios ENABLE ROW LEVEL SECURITY;
--
-- DROP POLICY IF EXISTS "negocios: ver propio" ON public.negocios;
-- CREATE POLICY "negocios: ver propio"
--   ON public.negocios
--   FOR SELECT
--   USING (id = get_my_negocio_id());


-- ============================================================
-- VERIFICACIÓN: ejecuta esto para confirmar que las policies
-- están activas. Debe devolver filas para cada tabla.
-- ============================================================
-- SELECT schemaname, tablename, policyname, cmd, qual
-- FROM pg_policies
-- WHERE schemaname = 'public'
-- ORDER BY tablename, cmd;
