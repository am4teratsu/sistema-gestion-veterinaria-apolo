import { spawn } from 'node:child_process';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local', quiet: true });
dotenv.config({ quiet: true });

const serverUrl = process.env.SIGNALR_SERVER_URL || 'http://127.0.0.1:5080';
const child = spawn(
  'dotnet',
  [
    'run',
    '--project',
    'signalr/Apolo.Realtime/Apolo.Realtime.csproj',
    '--urls',
    serverUrl,
  ],
  {
    cwd: process.cwd(),
    env: process.env,
    stdio: 'inherit',
  }
);

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});

function shutdown(signal) {
  if (!child.killed) {
    child.kill(signal);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
