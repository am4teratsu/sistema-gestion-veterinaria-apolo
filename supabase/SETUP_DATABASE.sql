-- =============================================================================
-- SETUP_DATABASE.sql — Script consolidado del MVP (Sprint 2: HU-01 a HU-05)
-- Proyecto: Sistema de Gestión Clínica y Control Epidemiológico Veterinario
-- Grupo Apolo
--
-- Consolida en orden de ejecución:
--   1. supabase/migrations/202612040001_initial_mvp_schema.sql
--   2. supabase/migrations/202612040002_enable_rls_policies.sql
--
-- Ejecutar manualmente en Supabase SQL Editor.
-- =============================================================================

BEGIN;

-- =============================================================================
-- PARTE 1: Esquema inicial del MVP (Tablas, restricciones, índices y triggers)
-- =============================================================================

-- Extensión para generación de UUIDs
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Función reutilizable para actualizar automáticamente updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. clients (HU-01: Registro de clientes / tutores)
-- -----------------------------------------------------------------------------
CREATE TABLE public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  document_number TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT chk_clients_full_name_not_empty CHECK (char_length(trim(full_name)) > 0),
  CONSTRAINT chk_clients_document_not_empty CHECK (char_length(trim(document_number)) > 0),
  CONSTRAINT chk_clients_phone_not_empty CHECK (char_length(trim(phone)) > 0),
  CONSTRAINT uq_clients_document_number UNIQUE (document_number),
  CONSTRAINT chk_clients_email_format CHECK (
    email IS NULL OR email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
  )
);

CREATE INDEX idx_clients_full_name ON public.clients (lower(full_name));

CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. pets (HU-02: Registro de mascotas)
-- -----------------------------------------------------------------------------
CREATE TABLE public.pets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  species TEXT NOT NULL,
  breed TEXT,
  age_years INTEGER,
  sex TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT chk_pets_name_not_empty CHECK (char_length(trim(name)) > 0),
  CONSTRAINT chk_pets_species_not_empty CHECK (char_length(trim(species)) > 0),
  CONSTRAINT chk_pets_age_non_negative CHECK (age_years IS NULL OR age_years >= 0)
);

CREATE INDEX idx_pets_owner_id ON public.pets (owner_id);
CREATE INDEX idx_pets_name ON public.pets (lower(name));

CREATE TRIGGER trg_pets_updated_at
  BEFORE UPDATE ON public.pets
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. appointments (HU-03: Agendamiento de citas veterinarias)
-- -----------------------------------------------------------------------------
CREATE TABLE public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE RESTRICT,
  veterinarian_name TEXT NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Programada',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT chk_appointments_vet_not_empty CHECK (char_length(trim(veterinarian_name)) > 0),
  CONSTRAINT chk_appointments_reason_not_empty CHECK (char_length(trim(reason)) > 0),
  CONSTRAINT chk_appointments_status_valid CHECK (status IN ('Programada', 'Cancelada', 'Atendida'))
);

-- Evitar citas activas duplicadas para el mismo veterinario, fecha y hora.
-- Las citas con estado 'Cancelada' no bloquean el horario.
CREATE UNIQUE INDEX idx_appointments_unique_active_slot
  ON public.appointments (lower(trim(veterinarian_name)), appointment_date, appointment_time)
  WHERE status <> 'Cancelada';

CREATE INDEX idx_appointments_pet_id ON public.appointments (pet_id);
CREATE INDEX idx_appointments_date_status ON public.appointments (appointment_date, status);

CREATE TRIGGER trg_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. consultations (HU-04: Historial clínico)
-- -----------------------------------------------------------------------------
CREATE TABLE public.consultations (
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
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT chk_consultations_diagnosis_not_empty CHECK (char_length(trim(diagnosis)) > 0),
  CONSTRAINT chk_consultations_weight_positive CHECK (weight_kg IS NULL OR weight_kg > 0)
);

CREATE INDEX idx_consultations_pet_id ON public.consultations (pet_id);
CREATE INDEX idx_consultations_appointment_id ON public.consultations (appointment_id);
CREATE INDEX idx_consultations_date ON public.consultations (consultation_date DESC);

CREATE TRIGGER trg_consultations_updated_at
  BEFORE UPDATE ON public.consultations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. pet_allergies (HU-04: Alergias registradas por mascota)
-- -----------------------------------------------------------------------------
CREATE TABLE public.pet_allergies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  consultation_id UUID REFERENCES public.consultations(id) ON DELETE SET NULL,
  allergy_name TEXT NOT NULL,
  observations TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT true,

  CONSTRAINT chk_pet_allergies_name_not_empty CHECK (char_length(trim(allergy_name)) > 0)
);

-- Evitar duplicar el nombre de la alergia para la misma mascota, permitiendo actualizarla.
CREATE UNIQUE INDEX idx_pet_allergies_unique_pet_allergy
  ON public.pet_allergies (pet_id, lower(trim(allergy_name)));

CREATE INDEX idx_pet_allergies_pet_id ON public.pet_allergies (pet_id);
CREATE INDEX idx_pet_allergies_active ON public.pet_allergies (pet_id, is_active);

-- -----------------------------------------------------------------------------
-- 6. vaccinations (HU-05: Vacunación)
-- -----------------------------------------------------------------------------
CREATE TABLE public.vaccinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID NOT NULL REFERENCES public.pets(id) ON DELETE RESTRICT,
  vaccine_name TEXT NOT NULL,
  batch_or_observation TEXT,
  application_date DATE NOT NULL,
  next_dose_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT chk_vaccinations_name_not_empty CHECK (char_length(trim(vaccine_name)) > 0),
  CONSTRAINT chk_vaccinations_next_dose_valid CHECK (next_dose_date >= application_date)
);

CREATE INDEX idx_vaccinations_pet_id ON public.vaccinations (pet_id);
CREATE INDEX idx_vaccinations_next_dose_date ON public.vaccinations (next_dose_date);

CREATE TRIGGER trg_vaccinations_updated_at
  BEFORE UPDATE ON public.vaccinations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- PARTE 2: Row Level Security (RLS) y políticas para usuarios autenticados
-- =============================================================================

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_allergies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios autenticados pueden gestionar clients"
  ON public.clients
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Usuarios autenticados pueden gestionar pets"
  ON public.pets
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Usuarios autenticados pueden gestionar appointments"
  ON public.appointments
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Usuarios autenticados pueden gestionar consultations"
  ON public.consultations
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Usuarios autenticados pueden gestionar pet_allergies"
  ON public.pet_allergies
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Usuarios autenticados pueden gestionar vaccinations"
  ON public.vaccinations
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

COMMIT;
