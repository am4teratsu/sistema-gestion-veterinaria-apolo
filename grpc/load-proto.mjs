import path from 'node:path';
import { fileURLToPath } from 'node:url';
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const protoPath = path.join(currentDir, 'proto', 'veterinaria.proto');

const packageDefinition = protoLoader.loadSync(protoPath, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: false,
  oneofs: true,
});

const descriptor = grpc.loadPackageDefinition(packageDefinition);

export const grpcPackage = descriptor.apolo.v1;
