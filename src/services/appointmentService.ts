import type {
  AppointmentInput,
  AppointmentStatus,
  AppointmentWithDetails,
} from '../types';
import { supabase } from './supabaseClient';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'La conexión con Supabase no está configurada. Verifica el archivo .env.'
    );
  }
  return supabase;
}

const APPOINTMENT_SELECT =
  '*, veterinarian:veterinarians(id, full_name, specialty, is_active), pet:pets(id, name, species, owner_id, owner:clients(id, full_name, document_number))';

export async function getAppointments(): Promise<AppointmentWithDetails[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('appointments')
    .select(APPOINTMENT_SELECT)
    .order('appointment_date', { ascending: true })
    .order('appointment_time', { ascending: true });

  if (error) {
    throw new Error(`No se pudieron cargar las citas: ${error.message}`);
  }

  return (data ?? []) as AppointmentWithDetails[];
}

export async function createAppointment(
  input: AppointmentInput
): Promise<AppointmentWithDetails> {
  const client = requireSupabase();
  const payload = {
    pet_id: input.pet_id,
    veterinarian_id: input.veterinarian_id,
    veterinarian_name: input.veterinarian_name.trim(),
    appointment_date: input.appointment_date,
    appointment_time: input.appointment_time,
    reason: input.reason.trim(),
    status: 'Programada' as const,
  };

  const { data, error } = await client
    .from('appointments')
    .insert(payload)
    .select(APPOINTMENT_SELECT)
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        'Ya existe una cita activa para ese veterinario en la fecha y hora seleccionadas.'
      );
    }
    if (error.code === '23503') {
      throw new Error('La mascota o el veterinario seleccionado no es válido.');
    }
    throw new Error(`No se pudo agendar la cita: ${error.message}`);
  }

  return data as AppointmentWithDetails;
}

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus
): Promise<AppointmentWithDetails> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('appointments')
    .update({ status })
    .eq('id', id)
    .select(APPOINTMENT_SELECT)
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        'No se puede reactivar la cita porque el veterinario ya tiene otro turno activo en ese horario.'
      );
    }
    throw new Error(`No se pudo actualizar el estado de la cita: ${error.message}`);
  }

  return data as AppointmentWithDetails;
}
