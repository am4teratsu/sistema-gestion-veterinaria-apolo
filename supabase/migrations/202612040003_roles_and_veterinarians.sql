-- =============================================================================
-- Migración 003: Perfiles, Roles (admin / veterinarian), Veterinarios y RLS
-- Proyecto: Sistema de Gestión Clínica y Control Epidemiológico Veterinario
-- Grupo Apolo
--
-- Ejecutar manualmente en Supabase SQL Editor sobre la base ya inicializada
-- con las migraciones 001 y 002 (no volver a ejecutar 001 ni 002).
-- =============================================================================

BEGIN;

-- =============================================================================
-- 1. Tabla public.profiles y sincronización segura con auth.users
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'veterinarian',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT chk_profiles_role_valid CHECK (role IN ('admin', 'veterinarian'))
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Trigger para crear automáticamente el perfil de cada nuevo usuario en auth.users
-- con rol predeterminado 'veterinarian'.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(pg_catalog.btrim(NEW.raw_user_meta_data->>'full_name'), ''),
      NULLIF(pg_catalog.split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Usuario'
    ),
    'veterinarian'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Crear perfiles para los usuarios existentes en auth.users que aún no tengan uno.
-- Todos inician como 'veterinarian'; ningún usuario recibe 'admin' automáticamente.
INSERT INTO public.profiles (id, full_name, role)
SELECT
  u.id,
  COALESCE(
    NULLIF(pg_catalog.btrim(u.raw_user_meta_data->>'full_name'), ''),
    NULLIF(pg_catalog.split_part(COALESCE(u.email, ''), '@', 1), ''),
    'Usuario'
  ),
  'veterinarian'
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL;

-- =============================================================================
-- 2. Funciones auxiliares seguras para verificación de roles en RLS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.role
  FROM public.profiles p
  WHERE p.id = auth.uid()
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.has_clinical_role()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('admin', 'veterinarian')
  );
$$;

REVOKE ALL ON FUNCTION public.has_clinical_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_clinical_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- =============================================================================
-- 3. Tabla public.veterinarians y relación segura con public.appointments
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.veterinarians (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  specialty TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT chk_veterinarians_full_name_not_empty CHECK (char_length(trim(full_name)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_veterinarians_full_name_normalized
  ON public.veterinarians (lower(trim(full_name)));

CREATE INDEX IF NOT EXISTS idx_veterinarians_is_active
  ON public.veterinarians (is_active);

DROP TRIGGER IF EXISTS trg_veterinarians_updated_at ON public.veterinarians;
CREATE TRIGGER trg_veterinarians_updated_at
  BEFORE UPDATE ON public.veterinarians
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3.1 Registrar primero los nombres de veterinarios ya existentes en appointments (sin duplicados)
INSERT INTO public.veterinarians (full_name)
SELECT DISTINCT ON (lower(trim(a.veterinarian_name))) trim(a.veterinarian_name)
FROM public.appointments a
WHERE a.veterinarian_name IS NOT NULL
  AND char_length(trim(a.veterinarian_name)) > 0
  AND NOT EXISTS (
    SELECT 1
    FROM public.veterinarians v
    WHERE lower(trim(v.full_name)) = lower(trim(a.veterinarian_name))
  )
ORDER BY lower(trim(a.veterinarian_name)), a.created_at ASC;

-- 3.2 Insertar los dos veterinarios iniciales si aún no existen
INSERT INTO public.veterinarians (full_name)
SELECT seed.full_name
FROM (
  VALUES
    ('Dra. Elena Vargas'),
    ('Dr. Mateo Ruiz')
) AS seed(full_name)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.veterinarians v
  WHERE lower(trim(v.full_name)) = lower(trim(seed.full_name))
);

-- 3.3 Agregar columna veterinarian_id a appointments (conservando veterinarian_name)
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS veterinarian_id UUID REFERENCES public.veterinarians(id) ON DELETE RESTRICT;

-- 3.4 Relacionar citas existentes utilizando veterinarian_name
UPDATE public.appointments a
SET veterinarian_id = v.id
FROM public.veterinarians v
WHERE lower(trim(a.veterinarian_name)) = lower(trim(v.full_name))
  AND a.veterinarian_id IS NULL;

-- 3.5 Verificar que todas las citas existentes tengan veterinarian_id asociado
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.appointments WHERE veterinarian_id IS NULL) THEN
    RAISE EXCEPTION 'Existen citas sin veterinarian_id asociado tras la migración.';
  END IF;
END;
$$;

ALTER TABLE public.appointments
  ALTER COLUMN veterinarian_id SET NOT NULL;

-- 3.6 Índices en appointments para veterinarian_id y prevención de conflictos por ID
CREATE INDEX IF NOT EXISTS idx_appointments_veterinarian_id
  ON public.appointments (veterinarian_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_unique_active_vet_id_slot
  ON public.appointments (veterinarian_id, appointment_date, appointment_time)
  WHERE status <> 'Cancelada';

-- =============================================================================
-- 4. Row Level Security (RLS) endurecido por roles
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.veterinarians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_allergies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;

-- Eliminar políticas permisivas anteriores de la migración 002
DROP POLICY IF EXISTS "Usuarios autenticados pueden gestionar clients" ON public.clients;
DROP POLICY IF EXISTS "Usuarios autenticados pueden gestionar pets" ON public.pets;
DROP POLICY IF EXISTS "Usuarios autenticados pueden gestionar appointments" ON public.appointments;
DROP POLICY IF EXISTS "Usuarios autenticados pueden gestionar consultations" ON public.consultations;
DROP POLICY IF EXISTS "Usuarios autenticados pueden gestionar pet_allergies" ON public.pet_allergies;
DROP POLICY IF EXISTS "Usuarios autenticados pueden gestionar vaccinations" ON public.vaccinations;

DROP POLICY IF EXISTS "authenticated_manage_clients" ON public.clients;
DROP POLICY IF EXISTS "authenticated_manage_pets" ON public.pets;
DROP POLICY IF EXISTS "authenticated_manage_appointments" ON public.appointments;
DROP POLICY IF EXISTS "authenticated_manage_consultations" ON public.consultations;
DROP POLICY IF EXISTS "authenticated_manage_pet_allergies" ON public.pet_allergies;
DROP POLICY IF EXISTS "authenticated_manage_vaccinations" ON public.vaccinations;

-- Políticas de public.profiles: solo lectura de su propio perfil; sin escritura desde frontend
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Políticas de public.veterinarians:
-- Todos los usuarios con perfil clínico (admin o veterinarian) pueden consultar (incluidos inactivos para historial).
-- Solo admin puede insertar y actualizar. No se permite DELETE físico.
DROP POLICY IF EXISTS "veterinarians_select_clinical_roles" ON public.veterinarians;
CREATE POLICY "veterinarians_select_clinical_roles"
  ON public.veterinarians
  FOR SELECT
  TO authenticated
  USING (public.has_clinical_role());

DROP POLICY IF EXISTS "veterinarians_insert_admin" ON public.veterinarians;
CREATE POLICY "veterinarians_insert_admin"
  ON public.veterinarians
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "veterinarians_update_admin" ON public.veterinarians;
CREATE POLICY "veterinarians_update_admin"
  ON public.veterinarians
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Políticas de tablas operativas (admin y veterinarian comparten acceso completo; usuarios sin perfil no tienen acceso)
DROP POLICY IF EXISTS "clients_clinical_roles_all" ON public.clients;
CREATE POLICY "clients_clinical_roles_all"
  ON public.clients
  FOR ALL
  TO authenticated
  USING (public.has_clinical_role())
  WITH CHECK (public.has_clinical_role());

DROP POLICY IF EXISTS "pets_clinical_roles_all" ON public.pets;
CREATE POLICY "pets_clinical_roles_all"
  ON public.pets
  FOR ALL
  TO authenticated
  USING (public.has_clinical_role())
  WITH CHECK (public.has_clinical_role());

DROP POLICY IF EXISTS "appointments_clinical_roles_all" ON public.appointments;
CREATE POLICY "appointments_clinical_roles_all"
  ON public.appointments
  FOR ALL
  TO authenticated
  USING (public.has_clinical_role())
  WITH CHECK (public.has_clinical_role());

DROP POLICY IF EXISTS "consultations_clinical_roles_all" ON public.consultations;
CREATE POLICY "consultations_clinical_roles_all"
  ON public.consultations
  FOR ALL
  TO authenticated
  USING (public.has_clinical_role())
  WITH CHECK (public.has_clinical_role());

DROP POLICY IF EXISTS "pet_allergies_clinical_roles_all" ON public.pet_allergies;
CREATE POLICY "pet_allergies_clinical_roles_all"
  ON public.pet_allergies
  FOR ALL
  TO authenticated
  USING (public.has_clinical_role())
  WITH CHECK (public.has_clinical_role());

DROP POLICY IF EXISTS "vaccinations_clinical_roles_all" ON public.vaccinations;
CREATE POLICY "vaccinations_clinical_roles_all"
  ON public.vaccinations
  FOR ALL
  TO authenticated
  USING (public.has_clinical_role())
  WITH CHECK (public.has_clinical_role());

COMMIT;
