import { supabase } from './supabaseClient';

export interface GrpcOwner {
  id: string;
  fullName: string;
}

export interface GrpcPet {
  id: string;
  ownerId: string;
  name: string;
  species: string;
  breed?: string;
  ageYears?: number;
  sex?: string;
}

export interface GrpcPetsResponse {
  owner: GrpcOwner;
  pets: GrpcPet[];
}

export async function getPetsByOwnerGrpc(
  ownerId: string
): Promise<GrpcPetsResponse> {
  if (!supabase) {
    throw new Error('La conexión con Supabase no está configurada.');
  }

  const { data } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;
  if (!accessToken) {
    throw new Error('La sesión expiró. Vuelve a iniciar sesión.');
  }

  const response = await fetch(
    `/api/grpc/owners/${encodeURIComponent(ownerId)}/pets`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  const payload = (await response.json()) as GrpcPetsResponse & {
    error?: string;
  };
  if (!response.ok) {
    throw new Error(payload.error || 'No se pudo completar la consulta gRPC.');
  }

  return payload;
}
