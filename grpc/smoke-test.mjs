import { spawn } from 'node:child_process';
import grpc from '@grpc/grpc-js';
import { grpcPackage } from './load-proto.mjs';

const serverAddress = '127.0.0.1:50059';
const serverProcess = spawn(process.execPath, ['grpc/server.mjs'], {
  cwd: process.cwd(),
  env: { ...process.env, GRPC_SERVER_ADDRESS: serverAddress },
  stdio: ['ignore', 'pipe', 'pipe'],
});

function stopServer() {
  if (!serverProcess.killed) {
    serverProcess.kill('SIGTERM');
  }
}

const startup = new Promise((resolve, reject) => {
  const timeout = setTimeout(() => {
    reject(new Error('El servidor gRPC no inició dentro del tiempo esperado.'));
  }, 8000);

  serverProcess.stdout.on('data', (chunk) => {
    if (String(chunk).includes('Servicio de consultas activo')) {
      clearTimeout(timeout);
      resolve();
    }
  });

  serverProcess.stderr.on('data', (chunk) => {
    const message = String(chunk).trim();
    if (message) {
      clearTimeout(timeout);
      reject(new Error(message));
    }
  });

  serverProcess.once('exit', (code) => {
    if (code && code !== 0) {
      clearTimeout(timeout);
      reject(new Error(`El servidor gRPC terminó con código ${code}.`));
    }
  });
});

try {
  await startup;
  const client = new grpcPackage.VeterinariaQueryService(
    serverAddress,
    grpc.credentials.createInsecure()
  );

  const error = await new Promise((resolve) => {
    client.listPetsByOwner(
      { ownerId: '00000000-0000-0000-0000-000000000000' },
      (callError) => resolve(callError)
    );
  });

  client.close();
  if (!error || error.code !== grpc.status.UNAUTHENTICATED) {
    throw new Error(
      'El servicio no aplicó la autenticación esperada en la prueba.'
    );
  }

  console.log('Prueba gRPC correcta: contrato accesible y sesión obligatoria.');
} finally {
  stopServer();
}
