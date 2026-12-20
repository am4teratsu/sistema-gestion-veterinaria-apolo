import grpc from '@grpc/grpc-js';
import dotenv from 'dotenv';
import express from 'express';
import { grpcPackage } from './load-proto.mjs';

dotenv.config({ path: '.env.local' });
dotenv.config();

const grpcAddress = process.env.GRPC_SERVER_ADDRESS || '127.0.0.1:50051';
const gatewayPort = Number(process.env.GRPC_GATEWAY_PORT || 3001);
const client = new grpcPackage.VeterinariaQueryService(
  grpcAddress,
  grpc.credentials.createInsecure()
);

const app = express();

app.get('/health', (_request, response) => {
  response.json({ status: 'ok', grpcAddress });
});

app.get('/api/grpc/owners/:ownerId/pets', (request, response) => {
  const authorization = request.header('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    response.status(401).json({ error: 'Se requiere una sesión válida.' });
    return;
  }

  const metadata = new grpc.Metadata();
  metadata.set('authorization', authorization);

  client.listPetsByOwner(
    { ownerId: request.params.ownerId },
    metadata,
    (error, result) => {
      if (error) {
        const statusByCode = {
          [grpc.status.INVALID_ARGUMENT]: 400,
          [grpc.status.UNAUTHENTICATED]: 401,
          [grpc.status.PERMISSION_DENIED]: 403,
          [grpc.status.NOT_FOUND]: 404,
          [grpc.status.UNAVAILABLE]: 503,
        };
        response
          .status(statusByCode[error.code] || 500)
          .json({ error: error.details || 'Falló la consulta gRPC.' });
        return;
      }

      response.json(result);
    }
  );
});

const httpServer = app.listen(gatewayPort, '127.0.0.1', () => {
  console.log(
    `[Gateway] Cliente gRPC disponible en http://127.0.0.1:${gatewayPort}`
  );
});

function shutdown() {
  client.close();
  httpServer.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
