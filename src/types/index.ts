export type UserRole = 'admin' | 'veterinarian';

export interface UserProfile {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface NavItem {
  path: string;
  label: string;
  subtitle?: string;
  iconName:
    | 'home'
    | 'users'
    | 'paw'
    | 'calendar'
    | 'clipboard'
    | 'syringe'
    | 'scissors'
    | 'network'
    | 'pill'
    | 'stethoscope';
  adminOnly?: boolean;
}

export type AppointmentStatus = 'Programada' | 'Cancelada' | 'Atendida';

export interface Client {
  id: string;
  full_name: string;
  document_number: string;
  phone: string;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientInput {
  full_name: string;
  document_number: string;
  phone: string;
  email?: string | null;
}

export interface Pet {
  id: string;
  owner_id: string;
  name: string;
  species: string;
  breed: string | null;
  age_years: number | null;
  sex: string | null;
  created_at: string;
  updated_at: string;
}

export interface PetInput {
  owner_id: string;
  name: string;
  species: string;
  breed?: string | null;
  age_years?: number | null;
  sex?: string | null;
}

export interface PetWithOwner extends Pet {
  owner?: Pick<Client, 'id' | 'full_name' | 'document_number' | 'phone'> | null;
}

export interface Veterinarian {
  id: string;
  full_name: string;
  specialty: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface VeterinarianInput {
  full_name: string;
  specialty?: string | null;
  is_active: boolean;
}

export interface Appointment {
  id: string;
  pet_id: string;
  veterinarian_id: string;
  veterinarian_name: string;
  appointment_date: string;
  appointment_time: string;
  reason: string;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export interface AppointmentInput {
  pet_id: string;
  veterinarian_id: string;
  veterinarian_name: string;
  appointment_date: string;
  appointment_time: string;
  reason: string;
}

export interface AppointmentWithDetails extends Appointment {
  veterinarian?: Pick<
    Veterinarian,
    'id' | 'full_name' | 'specialty' | 'is_active'
  > | null;
  pet?: (Pick<Pet, 'id' | 'name' | 'species' | 'owner_id'> & {
    owner?: Pick<Client, 'id' | 'full_name' | 'document_number'> | null;
  }) | null;
}

export interface Consultation {
  id: string;
  pet_id: string;
  appointment_id: string | null;
  veterinarian_name: string | null;
  consultation_date: string;
  symptoms: string | null;
  diagnosis: string;
  treatment: string | null;
  observations: string | null;
  weight_kg: number | null;
  created_at: string;
  updated_at: string;
}

export interface PetAllergy {
  id: string;
  pet_id: string;
  consultation_id: string | null;
  allergy_name: string;
  observations: string | null;
  recorded_at: string;
  is_active: boolean;
}

export interface Vaccination {
  id: string;
  pet_id: string;
  vaccine_name: string;
  batch_or_observation: string | null;
  application_date: string;
  next_dose_date: string;
  created_at: string;
  updated_at: string;
}
