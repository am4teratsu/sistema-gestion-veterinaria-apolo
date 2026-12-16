import { supabase } from './supabaseClient';
import { getPets } from './petService';

export interface VaccinationRecord {
  id: string;
  pet_id: string;
  vaccine_name: string;
  batch_or_observation: string | null;
  application_date: string;
  next_dose_date: string | null;
  created_at?: string;
}

export interface CreateVaccinationInput {
  pet_id: string;
  vaccine_name: string;
  batch_or_observation?: string;
  application_date: string;
  next_dose_date?: string;
}

export type VaccinationAlertStatus = 'overdue' | 'upcoming' | 'up_to_date';

export interface VaccinationAlertItem {
  id: string;
  petId: string;
  petName: string;
  petSpecies: string;
  ownerName: string;
  ownerPhone: string | null;
  vaccineName: string;
  applicationDate: string;
  nextDoseDate: string;
  daysDiff: number; // negativo = vencida hace X días, 0 = hoy, positivo = vence en X días
  status: VaccinationAlertStatus;
}

function calculateDaysDiff(dateStr: string): number {
  const today = new Date();
  const todayUtc = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const [year, month, day] = dateStr.slice(0, 10).split('-').map(Number);
  const targetUtc = Date.UTC(year, (month || 1) - 1, day || 1);

  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

function classifyAlertStatus(daysDiff: number): VaccinationAlertStatus {
  if (daysDiff < 0) return 'overdue';
  if (daysDiff <= 15) return 'upcoming';
  return 'up_to_date';
}

export async function getVaccinationsByPet(
  petId: string
): Promise<VaccinationRecord[]> {
  if (!supabase) {
    throw new Error('Supabase no está configurado en el entorno.');
  }

  const { data, error } = await supabase
    .from('vaccinations')
    .select(
      'id, pet_id, vaccine_name, batch_or_observation, application_date, next_dose_date, created_at'
    )
    .eq('pet_id', petId)
    .order('application_date', { ascending: false });

  if (error) {
    throw new Error(
      `No se pudieron cargar las vacunas: ${error.message}`
    );
  }

  return (data ?? []) as VaccinationRecord[];
}

export async function getVaccinationAlerts(): Promise<VaccinationAlertItem[]> {
  if (!supabase) {
    throw new Error('Supabase no está configurado en el entorno.');
  }

  const [pets, { data, error }] = await Promise.all([
    getPets(),
    supabase
      .from('vaccinations')
      .select(
        'id, pet_id, vaccine_name, batch_or_observation, application_date, next_dose_date, created_at'
      )
      .not('next_dose_date', 'is', null)
      .order('next_dose_date', { ascending: true }),
  ]);

  if (error) {
    throw new Error(
      `No se pudieron cargar las alertas de vacunación: ${error.message}`
    );
  }

  const petMap = new Map(pets.map((pet) => [pet.id, pet]));
  const rows = (data ?? []) as VaccinationRecord[];

  return rows
    .filter((row): row is VaccinationRecord & { next_dose_date: string } =>
      Boolean(row.next_dose_date)
    )
    .map((row) => {
      const pet = petMap.get(row.pet_id);
      const rawOwner = pet?.owner;
      const ownerObj = Array.isArray(rawOwner) ? rawOwner[0] : rawOwner;
      const daysDiff = calculateDaysDiff(row.next_dose_date);

      return {
        id: row.id,
        petId: row.pet_id,
        petName: pet?.name ?? 'Mascota no identificada',
        petSpecies: pet?.species ?? '',
        ownerName: ownerObj?.full_name ?? 'Sin tutor asignado',
        ownerPhone: ownerObj?.phone ?? null,
        vaccineName: row.vaccine_name,
        applicationDate: row.application_date,
        nextDoseDate: row.next_dose_date,
        daysDiff,
        status: classifyAlertStatus(daysDiff),
      };
    })
    .sort((a, b) => a.daysDiff - b.daysDiff);
}

export async function createVaccination(
  input: CreateVaccinationInput
): Promise<VaccinationRecord> {
  if (!supabase) {
    throw new Error('Supabase no está configurado en el entorno.');
  }

  const payload = {
    pet_id: input.pet_id,
    vaccine_name: input.vaccine_name.trim(),
    batch_or_observation: input.batch_or_observation?.trim() || null,
    application_date: input.application_date,
    next_dose_date: input.next_dose_date?.trim() || null,
  };

  const { data, error } = await supabase
    .from('vaccinations')
    .insert(payload)
    .select(
      'id, pet_id, vaccine_name, batch_or_observation, application_date, next_dose_date, created_at'
    )
    .single();

  if (error) {
    throw new Error(
      `No se pudo registrar la vacuna: ${error.message}`
    );
  }

  return data as VaccinationRecord;
}