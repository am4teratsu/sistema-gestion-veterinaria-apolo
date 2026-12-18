import { supabase } from './supabaseClient';

export type MovementType = 'entrada' | 'salida' | 'merma';

export interface Medication {
  id: string;
  name: string;
  presentation: string;
  unit: string;
  current_stock: number;
  min_stock: number;
  created_at: string;
  updated_at: string;
}

export interface MedicationInput {
  name: string;
  presentation: string;
  unit: string;
  current_stock: number;
  min_stock: number;
}

export interface MedicationMovement {
  id: string;
  medication_id: string;
  movement_type: MovementType;
  quantity: number;
  reason: string | null;
  created_at: string;
  medication?: Pick<Medication, 'id' | 'name' | 'presentation' | 'unit'>;
}

function requireSupabase() {
  if (!supabase) {
    throw new Error('La conexión con Supabase no está configurada.');
  }
  return supabase;
}

export async function getMedications(): Promise<Medication[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('medications')
    .select('*')
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`No se pudo cargar el inventario: ${error.message}`);
  }
  return (data ?? []) as Medication[];
}

export async function createMedication(
  input: MedicationInput
): Promise<Medication> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('medications')
    .insert({
      name: input.name.trim(),
      presentation: input.presentation.trim(),
      unit: input.unit.trim(),
      current_stock: input.current_stock,
      min_stock: input.min_stock,
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(
        'Ya existe un medicamento registrado con ese nombre y presentación.'
      );
    }
    throw new Error(`No se pudo registrar el medicamento: ${error.message}`);
  }
  return data as Medication;
}

export async function getRecentMedicationMovements(
  limit = 20
): Promise<MedicationMovement[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('medication_movements')
    .select(
      'id, medication_id, movement_type, quantity, reason, created_at, medication:medications(id, name, presentation, unit)'
    )
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`No se pudieron cargar los movimientos: ${error.message}`);
  }
  return (data ?? []) as unknown as MedicationMovement[];
}

export async function registerMedicationMovement(params: {
  medicationId: string;
  movementType: MovementType;
  quantity: number;
  reason?: string;
}): Promise<Medication> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('register_medication_movement', {
    p_medication_id: params.medicationId,
    p_movement_type: params.movementType,
    p_quantity: params.quantity,
    p_reason: params.reason?.trim() || null,
  });

  if (error) {
    throw new Error(error.message);
  }
  return data as Medication;
}