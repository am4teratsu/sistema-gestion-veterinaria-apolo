import type { Veterinarian, VeterinarianInput } from '../types';
import { supabase } from './supabaseClient';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'La conexión con Supabase no está configurada. Verifica el archivo .env.'
    );
  }
  return supabase;
}

export async function getVeterinarians(onlyActive = false): Promise<Veterinarian[]> {
  const client = requireSupabase();
  let query = client
    .from('veterinarians')
    .select('*')
    .order('full_name', { ascending: true });

  if (onlyActive) {
    query = query.eq('is_active', true);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`No se pudieron cargar los veterinarios: ${error.message}`);
  }

  return (data ?? []) as Veterinarian[];
}

export async function createVeterinarian(
  input: VeterinarianInput
): Promise<Veterinarian> {
  const client = requireSupabase();
  const payload = {
    full_name: input.full_name.trim(),
    specialty: input.specialty?.trim() ? input.specialty.trim() : null,
    is_active: input.is_active,
  };

  const { data, error } = await client
    .from('veterinarians')
    .insert(payload)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Ya existe un veterinario registrado con ese nombre.');
    }
    if (error.code === '42501') {
      throw new Error('No tienes permisos para registrar veterinarios.');
    }
    throw new Error(`No se pudo registrar el veterinario: ${error.message}`);
  }

  return data as Veterinarian;
}

export async function updateVeterinarian(
  id: string,
  input: VeterinarianInput
): Promise<Veterinarian> {
  const client = requireSupabase();
  const payload = {
    full_name: input.full_name.trim(),
    specialty: input.specialty?.trim() ? input.specialty.trim() : null,
    is_active: input.is_active,
  };

  const { data, error } = await client
    .from('veterinarians')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Ya existe otro veterinario registrado con ese nombre.');
    }
    if (error.code === '42501') {
      throw new Error('No tienes permisos para actualizar veterinarios.');
    }
    throw new Error(`No se pudo actualizar el veterinario: ${error.message}`);
  }

  return data as Veterinarian;
}

export async function setVeterinarianActiveStatus(
  id: string,
  isActive: boolean
): Promise<Veterinarian> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('veterinarians')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    if (error.code === '42501') {
      throw new Error(
        'No tienes permisos para cambiar el estado de veterinarios.'
      );
    }
    throw new Error(
      `No se pudo cambiar el estado del veterinario: ${error.message}`
    );
  }

  return data as Veterinarian;
}
