import type { Pet, PetInput, PetWithOwner } from '../types';
import { supabase } from './supabaseClient';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'La conexión con Supabase no está configurada. Verifica el archivo .env.'
    );
  }
  return supabase;
}

export async function getPets(): Promise<PetWithOwner[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('pets')
    .select('*, owner:clients(id, full_name, document_number, phone)')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`No se pudieron cargar las mascotas: ${error.message}`);
  }

  return (data ?? []) as PetWithOwner[];
}

export async function getPetsByOwner(ownerId: string): Promise<Pet[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('pets')
    .select('*')
    .eq('owner_id', ownerId)
    .order('name', { ascending: true });

  if (error) {
    throw new Error(
      `No se pudieron cargar las mascotas del cliente: ${error.message}`
    );
  }

  return (data ?? []) as Pet[];
}

export async function createPet(input: PetInput): Promise<PetWithOwner> {
  const client = requireSupabase();
  const payload = {
    owner_id: input.owner_id,
    name: input.name.trim(),
    species: input.species.trim(),
    breed: input.breed?.trim() ? input.breed.trim() : null,
    age_years:
      input.age_years !== undefined && input.age_years !== null
        ? input.age_years
        : null,
    sex: input.sex?.trim() ? input.sex.trim() : null,
  };

  const { data, error } = await client
    .from('pets')
    .insert(payload)
    .select('*, owner:clients(id, full_name, document_number, phone)')
    .single();

  if (error) {
    if (error.code === '23503') {
      throw new Error('El propietario seleccionado no es válido.');
    }
    throw new Error(`No se pudo registrar la mascota: ${error.message}`);
  }

  return data as PetWithOwner;
}

export async function updatePet(
  id: string,
  input: PetInput
): Promise<PetWithOwner> {
  const client = requireSupabase();
  const payload = {
    owner_id: input.owner_id,
    name: input.name.trim(),
    species: input.species.trim(),
    breed: input.breed?.trim() ? input.breed.trim() : null,
    age_years:
      input.age_years !== undefined && input.age_years !== null
        ? input.age_years
        : null,
    sex: input.sex?.trim() ? input.sex.trim() : null,
  };

  const { data, error } = await client
    .from('pets')
    .update(payload)
    .eq('id', id)
    .select('*, owner:clients(id, full_name, document_number, phone)')
    .single();

  if (error) {
    if (error.code === '23503') {
      throw new Error('El propietario seleccionado no es válido.');
    }
    throw new Error(`No se pudo actualizar la mascota: ${error.message}`);
  }

  return data as PetWithOwner;
}
