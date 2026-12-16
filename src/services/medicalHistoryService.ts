import { supabase } from './supabaseClient';

export interface ConsultationRecord {
  id: string;
  pet_id: string;
  appointment_id: string | null;
  veterinarian_name: string | null;
  consultation_date: string;
  symptoms: string | null;
  diagnosis: string | null;
  treatment: string | null;
  observations: string | null;
  weight_kg: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface PetAllergyRecord {
  id: string;
  pet_id: string;
  consultation_id: string | null;
  allergy_name: string;
  observations: string | null;
  recorded_at?: string;
  is_active: boolean;
}

export interface NewConsultationInput {
  pet_id: string;
  appointment_id?: string | null;
  veterinarian_name?: string | null;
  consultation_date: string;
  symptoms?: string | null;
  diagnosis?: string | null;
  treatment?: string | null;
  observations?: string | null;
  weight_kg?: number | null;
}

export interface NewPetAllergyInput {
  pet_id: string;
  consultation_id?: string | null;
  allergy_name: string;
  observations?: string | null;
  is_active?: boolean;
}

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'La conexión con Supabase no está configurada. Verifica el archivo .env.local.'
    );
  }
  return supabase;
}

export async function getConsultationsByPet(
  petId: string
): Promise<ConsultationRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('consultations')
    .select('*')
    .eq('pet_id', petId)
    .order('consultation_date', { ascending: false });

  if (error) {
    throw new Error(`No se pudieron cargar las consultas: ${error.message}`);
  }

  return (data ?? []) as ConsultationRecord[];
}

export async function getAllergiesByPet(
  petId: string
): Promise<PetAllergyRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('pet_allergies')
    .select('*')
    .eq('pet_id', petId)
    .order('recorded_at', { ascending: false });

  if (error) {
    throw new Error(`No se pudieron cargar las alergias: ${error.message}`);
  }

  return (data ?? []) as PetAllergyRecord[];
}

export async function createConsultation(
  input: NewConsultationInput
): Promise<ConsultationRecord> {
  const client = requireSupabase();
  const payload = {
    pet_id: input.pet_id,
    appointment_id: input.appointment_id || null,
    veterinarian_name: input.veterinarian_name?.trim() || null,
    consultation_date: input.consultation_date,
    symptoms: input.symptoms?.trim() || null,
    diagnosis: input.diagnosis?.trim() || null,
    treatment: input.treatment?.trim() || null,
    observations: input.observations?.trim() || null,
    weight_kg:
      input.weight_kg !== undefined && input.weight_kg !== null
        ? input.weight_kg
        : null,
  };

  const { data, error } = await client
    .from('consultations')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new Error(`No se pudo registrar la consulta: ${error.message}`);
  }

  return data as ConsultationRecord;
}

export async function createPetAllergy(
  input: NewPetAllergyInput
): Promise<PetAllergyRecord> {
  const client = requireSupabase();
  const payload = {
    pet_id: input.pet_id,
    consultation_id: input.consultation_id || null,
    allergy_name: input.allergy_name.trim(),
    observations: input.observations?.trim() || null,
    is_active: input.is_active ?? true,
  };

  const { data, error } = await client
    .from('pet_allergies')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new Error(`No se pudo registrar la alergia: ${error.message}`);
  }

  return data as PetAllergyRecord;
}