BEGIN;

-- =============================================================================
-- 1. Verificación previa de compatibilidad con versiones anteriores de Apolo
-- =============================================================================

DO $$
DECLARE
  v_has_clients BOOLEAN := to_regclass('public.clients') IS NOT NULL;
  v_has_pets BOOLEAN := to_regclass('public.pets') IS NOT NULL;
  v_has_appointments BOOLEAN := to_regclass('public.appointments') IS NOT NULL;
  v_has_consultations BOOLEAN := to_regclass('public.consultations') IS NOT NULL;
  v_has_pet_allergies BOOLEAN := to_regclass('public.pet_allergies') IS NOT NULL;
  v_has_vaccinations BOOLEAN := to_regclass('public.vaccinations') IS NOT NULL;
  v_has_profiles BOOLEAN := to_regclass('public.profiles') IS NOT NULL;
  v_has_veterinarians BOOLEAN := to_regclass('public.veterinarians') IS NOT NULL;
BEGIN
  -- Evitar actualizar tablas hijas huérfanas sin sus tablas padre esperadas
  IF v_has_pets AND NOT v_has_clients THEN
    RAISE EXCEPTION 'Estructura incompatible: existe public.pets pero falta public.clients.';
  END IF;

  IF (v_has_appointments OR v_has_consultations OR v_has_pet_allergies OR v_has_vaccinations)
     AND NOT v_has_pets THEN
    RAISE EXCEPTION 'Estructura incompatible: existen tablas clínicas dependientes pero falta public.pets.';
  END IF;

  -- Verificar columnas clave en tablas existentes
  IF v_has_clients AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'clients'
      AND column_name = 'id' AND data_type = 'uuid'
  ) THEN
    RAISE EXCEPTION 'Estructura incompatible en public.clients: la columna id debe ser UUID.';
  END IF;

  IF v_has_clients AND (
    NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'full_name')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'document_number')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'phone')
  ) THEN
    RAISE EXCEPTION 'Estructura incompatible en public.clients: faltan columnas obligatorias del esquema de Apolo.';
  END IF;

  IF v_has_pets AND (
    NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pets' AND column_name = 'id' AND data_type = 'uuid')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pets' AND column_name = 'owner_id' AND data_type = 'uuid')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pets' AND column_name = 'name')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pets' AND column_name = 'species')
  ) THEN
    RAISE EXCEPTION 'Estructura incompatible en public.pets: no corresponde al esquema de Apolo.';
  END IF;

  IF v_has_appointments AND (
    NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'id' AND data_type = 'uuid')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'pet_id' AND data_type = 'uuid')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'veterinarian_name')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'appointment_date')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'appointments' AND column_name = 'appointment_time')
  ) THEN
    RAISE EXCEPTION 'Estructura incompatible en public.appointments: no corresponde al esquema de Apolo.';
  END IF;

  IF v_has_appointments AND EXISTS (
    SELECT 1 FROM public.appointments
    WHERE veterinarian_name IS NULL OR char_length(trim(veterinarian_name)) = 0
  ) THEN
    RAISE EXCEPTION 'No se puede migrar public.appointments: existen citas sin veterinarian_name.';
  END IF;

  IF v_has_profiles AND (
    NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'id' AND data_type = 'uuid')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'role')
  ) THEN
    RAISE EXCEPTION 'Estructura incompatible en public.profiles: no corresponde al esquema de Apolo.';
  END IF;

  IF v_has_veterinarians AND (
    NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'veterinarians' AND column_name = 'id' AND data_type = 'uuid')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'veterinarians' AND column_name = 'full_name')
  ) THEN
    RAISE EXCEPTION 'Estructura incompatible en public.veterinarians: no corresponde al esquema de Apolo.';
  END IF;

  IF v_has_consultations AND (
    NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'consultations' AND column_name = 'id' AND data_type = 'uuid')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'consultations' AND column_name = 'pet_id' AND data_type = 'uuid')
  ) THEN
    RAISE EXCEPTION 'Estructura incompatible en public.consultations: no corresponde al esquema de Apolo.';
  END IF;

  IF v_has_pet_allergies AND (
    NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pet_allergies' AND column_name = 'id' AND data_type = 'uuid')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pet_allergies' AND column_name = 'pet_id' AND data_type = 'uuid')
  ) THEN
    RAISE EXCEPTION 'Estructura incompatible en public.pet_allergies: no corresponde al esquema de Apolo.';
  END IF;

  IF v_has_vaccinations AND (
    NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vaccinations' AND column_name = 'id' AND data_type = 'uuid')
    OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vaccinations' AND column_name = 'pet_id' AND data_type = 'uuid')
  ) THEN
    RAISE EXCEPTION 'Estructura incompatible en public.vaccinations: no corresponde al esquema de Apolo.';
  END IF;
END;
$$;

-- =============================================================================
-- 2. Extensiones y función utilitaria para updated_at
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- =============================================================================
-- 3. Tablas, columnas faltantes, restricciones, índices y triggers
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 3.1 public.profiles (Perfiles y roles de acceso: admin | veterinarian)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'veterinarian',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'veterinarian',
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_profiles_role_valid'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT chk_profiles_role_valid CHECK (role IN ('admin', 'veterinarian'));
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3.2 public.clients (Tutores / clientes)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  document_number TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_clients_full_name_not_empty'
      AND conrelid = 'public.clients'::regclass
  ) THEN
    ALTER TABLE public.clients
      ADD CONSTRAINT chk_clients_full_name_not_empty CHECK (char_length(trim(full_name)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_clients_document_not_empty'
      AND conrelid = 'public.clients'::regclass
  ) THEN
    ALTER TABLE public.clients
      ADD CONSTRAINT chk_clients_document_not_empty CHECK (char_length(trim(document_number)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_clients_phone_not_empty'
      AND conrelid = 'public.clients'::regclass
  ) THEN
    ALTER TABLE public.clients
      ADD CONSTRAINT chk_clients_phone_not_empty CHECK (char_length(trim(phone)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'uq_clients_document_number'
      AND conrelid = 'public.clients'::regclass
  ) THEN
    ALTER TABLE public.clients
      ADD CONSTRAINT uq_clients_document_number UNIQUE (document_number);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_clients_email_format'
      AND conrelid = 'public.clients'::regclass
  ) THEN
    ALTER TABLE public.clients
      ADD CONSTRAINT chk_clients_email_format CHECK (
        email IS NULL OR email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
      );
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_clients_full_name ON public.clients (lower(full_name));

DROP TRIGGER IF EXISTS trg_clients_updated_at ON public.clients;
CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3.3 public.pets (Mascotas vinculadas a un tutor)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  species TEXT NOT NULL,
  breed TEXT,
  age_years INTEGER,
  sex TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.pets
  ADD COLUMN IF NOT EXISTS breed TEXT,
  ADD COLUMN IF NOT EXISTS age_years INTEGER,
  ADD COLUMN IF NOT EXISTS sex TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_pets_name_not_empty'
      AND conrelid = 'public.pets'::regclass
  ) THEN
    ALTER TABLE public.pets
      ADD CONSTRAINT chk_pets_name_not_empty CHECK (char_length(trim(name)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_pets_species_not_empty'
      AND conrelid = 'public.pets'::regclass
  ) THEN
    ALTER TABLE public.pets
      ADD CONSTRAINT chk_pets_species_not_empty CHECK (char_length(trim(species)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_pets_age_non_negative'
      AND conrelid = 'public.pets'::regclass
  ) THEN
    ALTER TABLE public.pets
      ADD CONSTRAINT chk_pets_age_non_negative CHECK (age_years IS NULL OR age_years >= 0);
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_pets_owner_id ON public.pets (owner_id);
CREATE INDEX IF NOT EXISTS idx_pets_name ON public.pets (lower(name));

DROP TRIGGER IF EXISTS trg_pets_updated_at ON public.pets;
CREATE TRIGGER trg_pets_updated_at
  BEFORE UPDATE ON public.pets
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3.4 public.veterinarians (Catálogo de profesionales veterinarios)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.veterinarians (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  specialty TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.veterinarians
  ADD COLUMN IF NOT EXISTS specialty TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_veterinarians_full_name_not_empty'
      AND conrelid = 'public.veterinarians'::regclass
  ) THEN
    ALTER TABLE public.veterinarians
      ADD CONSTRAINT chk_veterinarians_full_name_not_empty CHECK (char_length(trim(full_name)) > 0);
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_veterinarians_full_name_normalized
  ON public.veterinarians (lower(trim(full_name)));

CREATE INDEX IF NOT EXISTS idx_veterinarians_is_active
  ON public.veterinarians (is_active);

DROP TRIGGER IF EXISTS trg_veterinarians_updated_at ON public.veterinarians;
CREATE TRIGGER trg_veterinarians_updated_at
  BEFORE UPDATE ON public.veterinarians
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3.5 public.appointments (Citas veterinarias y migración segura de veterinarios)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE RESTRICT,
  veterinarian_id UUID REFERENCES public.veterinarians(id) ON DELETE RESTRICT,
  veterinarian_name TEXT NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Programada',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS veterinarian_id UUID REFERENCES public.veterinarians(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Programada',
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Registrar en public.veterinarians únicamente los nombres ya presentes en citas previas
-- (sin duplicados y sin insertar veterinarios ficticios de prueba)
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

-- Asociar citas existentes que aún no tengan veterinarian_id
UPDATE public.appointments a
SET veterinarian_id = v.id
FROM public.veterinarians v
WHERE lower(trim(a.veterinarian_name)) = lower(trim(v.full_name))
  AND a.veterinarian_id IS NULL;

-- Garantizar que todas las citas tengan su veterinario asociado antes de fijar NOT NULL
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.appointments WHERE veterinarian_id IS NULL) THEN
    RAISE EXCEPTION 'Existen citas sin veterinarian_id asociado después de la actualización.';
  END IF;
END;
$$;

ALTER TABLE public.appointments
  ALTER COLUMN veterinarian_id SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_appointments_vet_not_empty'
      AND conrelid = 'public.appointments'::regclass
  ) THEN
    ALTER TABLE public.appointments
      ADD CONSTRAINT chk_appointments_vet_not_empty CHECK (char_length(trim(veterinarian_name)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_appointments_reason_not_empty'
      AND conrelid = 'public.appointments'::regclass
  ) THEN
    ALTER TABLE public.appointments
      ADD CONSTRAINT chk_appointments_reason_not_empty CHECK (char_length(trim(reason)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_appointments_status_valid'
      AND conrelid = 'public.appointments'::regclass
  ) THEN
    ALTER TABLE public.appointments
      ADD CONSTRAINT chk_appointments_status_valid CHECK (status IN ('Programada', 'Cancelada', 'Atendida'));
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_unique_active_vet_id_slot
  ON public.appointments (veterinarian_id, appointment_date, appointment_time)
  WHERE status <> 'Cancelada';

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_unique_active_slot
  ON public.appointments (lower(trim(veterinarian_name)), appointment_date, appointment_time)
  WHERE status <> 'Cancelada';

CREATE INDEX IF NOT EXISTS idx_appointments_pet_id ON public.appointments (pet_id);
CREATE INDEX IF NOT EXISTS idx_appointments_veterinarian_id ON public.appointments (veterinarian_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date_status ON public.appointments (appointment_date, status);

DROP TRIGGER IF EXISTS trg_appointments_updated_at ON public.appointments;
CREATE TRIGGER trg_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3.6 public.consultations (Historial clínico)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.consultations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE RESTRICT,
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  veterinarian_name TEXT,
  consultation_date DATE NOT NULL DEFAULT CURRENT_DATE,
  symptoms TEXT,
  diagnosis TEXT NOT NULL,
  treatment TEXT,
  observations TEXT,
  weight_kg NUMERIC(6, 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.consultations
  ADD COLUMN IF NOT EXISTS appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS veterinarian_name TEXT,
  ADD COLUMN IF NOT EXISTS consultation_date DATE NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS symptoms TEXT,
  ADD COLUMN IF NOT EXISTS treatment TEXT,
  ADD COLUMN IF NOT EXISTS observations TEXT,
  ADD COLUMN IF NOT EXISTS weight_kg NUMERIC(6, 2),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_consultations_diagnosis_not_empty'
      AND conrelid = 'public.consultations'::regclass
  ) THEN
    ALTER TABLE public.consultations
      ADD CONSTRAINT chk_consultations_diagnosis_not_empty CHECK (char_length(trim(diagnosis)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_consultations_weight_positive'
      AND conrelid = 'public.consultations'::regclass
  ) THEN
    ALTER TABLE public.consultations
      ADD CONSTRAINT chk_consultations_weight_positive CHECK (weight_kg IS NULL OR weight_kg > 0);
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_consultations_pet_id ON public.consultations (pet_id);
CREATE INDEX IF NOT EXISTS idx_consultations_appointment_id ON public.consultations (appointment_id);
CREATE INDEX IF NOT EXISTS idx_consultations_date ON public.consultations (consultation_date DESC);

DROP TRIGGER IF EXISTS trg_consultations_updated_at ON public.consultations;
CREATE TRIGGER trg_consultations_updated_at
  BEFORE UPDATE ON public.consultations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3.7 public.pet_allergies (Alergias registradas por mascota)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pet_allergies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  consultation_id UUID REFERENCES public.consultations(id) ON DELETE SET NULL,
  allergy_name TEXT NOT NULL,
  observations TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT true
);

ALTER TABLE public.pet_allergies
  ADD COLUMN IF NOT EXISTS consultation_id UUID REFERENCES public.consultations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS observations TEXT,
  ADD COLUMN IF NOT EXISTS recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_pet_allergies_name_not_empty'
      AND conrelid = 'public.pet_allergies'::regclass
  ) THEN
    ALTER TABLE public.pet_allergies
      ADD CONSTRAINT chk_pet_allergies_name_not_empty CHECK (char_length(trim(allergy_name)) > 0);
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_pet_allergies_unique_pet_allergy
  ON public.pet_allergies (pet_id, lower(trim(allergy_name)));

CREATE INDEX IF NOT EXISTS idx_pet_allergies_pet_id ON public.pet_allergies (pet_id);
CREATE INDEX IF NOT EXISTS idx_pet_allergies_active ON public.pet_allergies (pet_id, is_active);

-- -----------------------------------------------------------------------------
-- 3.8 public.vaccinations (Registro de vacunación)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vaccinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE RESTRICT,
  vaccine_name TEXT NOT NULL,
  batch_or_observation TEXT,
  application_date DATE NOT NULL,
  next_dose_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.vaccinations
  ADD COLUMN IF NOT EXISTS batch_or_observation TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_vaccinations_name_not_empty'
      AND conrelid = 'public.vaccinations'::regclass
  ) THEN
    ALTER TABLE public.vaccinations
      ADD CONSTRAINT chk_vaccinations_name_not_empty CHECK (char_length(trim(vaccine_name)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_vaccinations_next_dose_valid'
      AND conrelid = 'public.vaccinations'::regclass
  ) THEN
    ALTER TABLE public.vaccinations
      ADD CONSTRAINT chk_vaccinations_next_dose_valid CHECK (next_dose_date >= application_date);
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_vaccinations_pet_id ON public.vaccinations (pet_id);
CREATE INDEX IF NOT EXISTS idx_vaccinations_next_dose_date ON public.vaccinations (next_dose_date);

DROP TRIGGER IF EXISTS trg_vaccinations_updated_at ON public.vaccinations;
CREATE TRIGGER trg_vaccinations_updated_at
  BEFORE UPDATE ON public.vaccinations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 4. Sincronización automática de perfiles y usuarios existentes
-- =============================================================================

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

-- Crear perfiles faltantes para cuentas ya existentes en auth.users.
-- Todos reciben el rol predeterminado 'veterinarian'; ningún usuario se
-- promueve automáticamente a 'admin'.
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
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 5. Funciones auxiliares seguras para verificación de roles en RLS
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
-- 6. Row Level Security (RLS) y políticas definitivas por roles
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.veterinarians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_allergies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;

-- Eliminar posibles políticas permisivas de versiones anteriores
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

-- profiles: cada usuario autenticado solo puede leer su propio perfil;
-- no se permite crear, actualizar ni eliminar perfiles desde el frontend.
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- veterinarians: ambos roles clínicos pueden consultar (incluidos inactivos
-- para citas históricas); únicamente admin puede registrar o editar.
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

-- Tablas operativas: acceso CRUD completo para usuarios con rol admin o veterinarian.
-- Los usuarios sin sesión o sin perfil válido no tienen acceso.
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

CREATE TABLE IF NOT EXISTS public.medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  presentation TEXT NOT NULL,
  unit TEXT NOT NULL,
  current_stock INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_medications_name_not_empty CHECK (char_length(trim(name)) > 0),
  CONSTRAINT chk_medications_presentation_not_empty CHECK (char_length(trim(presentation)) > 0),
  CONSTRAINT chk_medications_unit_not_empty CHECK (char_length(trim(unit)) > 0),
  CONSTRAINT chk_medications_current_stock_non_negative CHECK (current_stock >= 0),
  CONSTRAINT chk_medications_min_stock_non_negative CHECK (min_stock >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_medications_name_presentation
  ON public.medications (lower(trim(name)), lower(trim(presentation)));

DROP TRIGGER IF EXISTS trg_medications_updated_at ON public.medications;
CREATE TRIGGER trg_medications_updated_at
  BEFORE UPDATE ON public.medications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.medication_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medication_id UUID NOT NULL REFERENCES public.medications(id) ON DELETE RESTRICT,
  movement_type TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  reason TEXT,
  performed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_medication_movements_type_valid CHECK (movement_type IN ('entrada', 'salida', 'merma')),
  CONSTRAINT chk_medication_movements_qty_positive CHECK (quantity > 0)
);

CREATE INDEX IF NOT EXISTS idx_medication_movements_medication_id
  ON public.medication_movements (medication_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.register_medication_movement(
  p_medication_id UUID,
  p_movement_type TEXT,
  p_quantity INTEGER,
  p_reason TEXT DEFAULT NULL
)
RETURNS public.medications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_med public.medications%ROWTYPE;
  v_new_stock INTEGER;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Acceso denegado: solo el administrador puede registrar movimientos de inventario.';
  END IF;

  IF p_movement_type NOT IN ('entrada', 'salida', 'merma') THEN
    RAISE EXCEPTION 'Tipo de movimiento inválido: %', p_movement_type;
  END IF;

  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'La cantidad del movimiento debe ser mayor a 0.';
  END IF;

  SELECT *
  INTO v_med
  FROM public.medications
  WHERE id = p_medication_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'El medicamento seleccionado no existe.';
  END IF;

  IF p_movement_type = 'entrada' THEN
    v_new_stock := v_med.current_stock + p_quantity;
  ELSE
    IF v_med.current_stock < p_quantity THEN
      RAISE EXCEPTION 'Stock insuficiente: disponible % %, se intentó descontar %.',
        v_med.current_stock, v_med.unit, p_quantity;
    END IF;
    v_new_stock := v_med.current_stock - p_quantity;
  END IF;

  UPDATE public.medications
  SET current_stock = v_new_stock
  WHERE id = p_medication_id
  RETURNING * INTO v_med;

  INSERT INTO public.medication_movements (
    medication_id,
    movement_type,
    quantity,
    reason,
    performed_by
  )
  VALUES (
    p_medication_id,
    p_movement_type,
    p_quantity,
    NULLIF(pg_catalog.btrim(COALESCE(p_reason, '')), ''),
    auth.uid()
  );

  RETURN v_med;
END;
$$;

REVOKE ALL ON FUNCTION public.register_medication_movement(UUID, TEXT, INTEGER, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_medication_movement(UUID, TEXT, INTEGER, TEXT) TO authenticated;

ALTER TABLE public.medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medication_movements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "medications_admin_all" ON public.medications;
CREATE POLICY "medications_admin_all"
  ON public.medications
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "medication_movements_admin_all" ON public.medication_movements;
CREATE POLICY "medication_movements_admin_all"
  ON public.medication_movements
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.medications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.medication_movements TO authenticated;

COMMIT;
COMMIT;
