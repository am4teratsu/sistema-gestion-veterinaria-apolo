-- =============================================================================
-- Migración 002: Row Level Security (RLS) y políticas para usuarios autenticados
-- Proyecto: Sistema de Gestión Clínica y Control Epidemiológico Veterinario
-- Grupo Apolo
-- =============================================================================

-- Habilitar RLS en todas las tablas del MVP
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_allergies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;

-- Políticas sencillas: permitir operaciones CRUD únicamente a usuarios autenticados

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
