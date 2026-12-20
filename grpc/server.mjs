import grpc from '@grpc/grpc-js';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { grpcPackage } from './load-proto.mjs';

dotenv.config({ path: '.env.local' });
dotenv.config();

const serverAddress = process.env.GRPC_SERVER_ADDRESS || '127.0.0.1:50051';
const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();

function grpcError(code, message) {
  return { code, message };
}

function getAuthorization(call) {
  const values = call.metadata.get('authorization');
  const value = values.length > 0 ? String(values[0]) : '';
  return value.startsWith('Bearer ') ? value : null;
}

function createAuthenticatedSupabase(authorization) {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw grpcError(
      grpc.status.FAILED_PRECONDITION,
      'Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local.'
    );
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: { Authorization: authorization },
    },
  });
}

async function listPetsByOwner(call, callback) {
  const ownerId = call.request.ownerId?.trim();
  if (!ownerId) {
    callback(
      grpcError(grpc.status.INVALID_ARGUMENT, 'El owner_id es obligatorio.')
    );
    return;
  }

  const authorization = getAuthorization(call);
  if (!authorization) {
    callback(
      grpcError(grpc.status.UNAUTHENTICATED, 'Se requiere una sesión válida.')
    );
    return;
  }

  try {
    const supabase = createAuthenticatedSupabase(authorization);
    const [{ data: owner, error: ownerError }, { data: pets, error: petsError }] =
      await Promise.all([
        supabase
          .from('clients')
          .select('id, full_name')
          .eq('id', ownerId)
          .maybeSingle(),
        supabase
          .from('pets')
          .select('id, owner_id, name, species, breed, age_years, sex')
          .eq('owner_id', ownerId)
          .order('name', { ascending: true }),
      ]);

    if (ownerError) {
      callback(grpcError(grpc.status.INTERNAL, ownerError.message));
      return;
    }
    if (!owner) {
      callback(grpcError(grpc.status.NOT_FOUND, 'El tutor no existe.'));
      return;
    }
    if (petsError) {
      callback(grpcError(grpc.status.INTERNAL, petsError.message));
      return;
    }

    callback(null, {
      owner: {
        id: owner.id,
        fullName: owner.full_name,
      },
      pets: (pets ?? []).map((pet) => ({
        id: pet.id,
        ownerId: pet.owner_id,
        name: pet.name,
        species: pet.species,
        breed: pet.breed ?? undefined,
        ageYears: pet.age_years ?? undefined,
        sex: pet.sex ?? undefined,
      })),
    });
  } catch (error) {
    callback(
      error?.code !== undefined
        ? error
        : grpcError(
            grpc.status.INTERNAL,
            error instanceof Error ? error.message : 'Error interno del servicio.'
          )
    );
  }
}

const server = new grpc.Server();
server.addService(grpcPackage.VeterinariaQueryService.service, {
  listPetsByOwner,
});

server.bindAsync(
  serverAddress,
  grpc.ServerCredentials.createInsecure(),
  (error) => {
    if (error) {
      console.error('[gRPC] No se pudo iniciar el servidor:', error.message);
      process.exitCode = 1;
      return;
    }
    console.log(`[gRPC] Servicio de consultas activo en ${serverAddress}`);
  }
);

function shutdown() {
  server.tryShutdown(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
