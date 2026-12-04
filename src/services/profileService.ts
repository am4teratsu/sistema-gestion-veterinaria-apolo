import type { UserProfile } from '../types';
import { supabase } from './supabaseClient';

export async function getMyProfile(userId: string): Promise<UserProfile | null> {
  if (!supabase) {
    throw new Error(
      'La conexión con Supabase no está configurada. Verifica el archivo .env.'
    );
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo consultar el perfil del usuario: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  if (data.role !== 'admin' && data.role !== 'veterinarian') {
    throw new Error('El perfil del usuario tiene un rol no válido.');
  }

  return data as UserProfile;
}
