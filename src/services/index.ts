export { supabase, isSupabaseConfigured } from './supabaseClient';
export { getMyProfile } from './profileService';
export { getClients, createClient, updateClient } from './clientService';
export { getPets, getPetsByOwner, createPet, updatePet } from './petService';
export {
  getVeterinarians,
  createVeterinarian,
  updateVeterinarian,
  setVeterinarianActiveStatus,
} from './veterinarianService';
export {
  getAppointments,
  createAppointment,
  updateAppointmentStatus,
} from './appointmentService';
