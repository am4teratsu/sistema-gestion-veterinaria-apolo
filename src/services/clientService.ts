import type { Client, ClientInput } from '../types';
import { supabase } from './supabaseClient';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'La conexión con Supabase no está configurada. Verifica el archivo .env.'
    );
  }
  return supabase;
}

export async function getClients(): Promise<Client[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('clients')
    .select('*')
    .order('full_name', { ascending: true });

  if (error) {
    throw new Error(`No se pudieron cargar los clientes: ${error.message}`);
  }

  return (data ?? []) as Client[];
}

export async function createClient(input: ClientInput): Promise<Client> {
  const client = requireSupabase();
  const payload = {
    full_name: input.full_name.trim(),
    document_number: input.document_number.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() ? input.email.trim() : null,
  };

  const { data, error } = await client
    .from('clients')
    .insert(payload)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        'Ya existe un cliente registrado con ese número de documento.'
      );
    }
    throw new Error(`No se pudo guardar el cliente: ${error.message}`);
  }

  return data as Client;
}

export async function updateClient(
  id: string,
  input: ClientInput
): Promise<Client> {
  const client = requireSupabase();
  const payload = {
    full_name: input.full_name.trim(),
    document_number: input.document_number.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() ? input.email.trim() : null,
  };

  const { data, error } = await client
    .from('clients')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        'Ya existe otro cliente registrado con ese número de documento.'
      );
    }
    throw new Error(`No se pudo actualizar el cliente: ${error.message}`);
  }

  return data as Client;
}
