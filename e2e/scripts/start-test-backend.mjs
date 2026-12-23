import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const backendDir = process.env.BACKEND_DIR
  ? path.resolve(process.env.BACKEND_DIR)
  : path.resolve(currentDir, '../../../backend');
const jarPath = path.join(backendDir, 'target', 'prep-deploy-portal-0.0.1-SNAPSHOT.jar');

if (!fs.existsSync(jarPath)) {
  console.error(
    `Backend JAR not found at ${jarPath}. Run backend package build first or set BACKEND_DIR / PW_EXTERNAL_BACKEND=true.`,
  );
  process.exit(1);
}

const frontendUrl = new URL(process.env.FRONTEND_URL || 'http://127.0.0.1:5174');
const backendUrl = new URL(process.env.BACKEND_URL || 'http://127.0.0.1:8081');
const frontendPort = frontendUrl.port || '5174';
const backendPort = backendUrl.port || '8081';

const corsOrigins = Array.from(
  new Set([
    frontendUrl.origin,
    `http://localhost:${frontendPort}`,
    `http://127.0.0.1:${frontendPort}`,
  ]),
).join(',');

const candidates = [
  process.env.E2E_JAVA_BIN,
  'C:\\Program Files\\Java\\jdk-21.0.10\\bin\\java.exe',
  process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', 'java.exe') : null,
  'java',
].filter(Boolean);

const javaBin = candidates.find((candidate) => candidate === 'java' || fs.existsSync(candidate)) ?? 'java';

const e2eDataDir = path.join(backendDir, 'target', 'e2e-data');
fs.mkdirSync(e2eDataDir, { recursive: true });
const e2eDbUrl = `jdbc:h2:file:${e2eDataDir.replace(/\\/g, '/')}/prepdeploy_e2e;DB_CLOSE_DELAY=-1`;

const child = spawn(javaBin, ['-jar', jarPath], {
  cwd: backendDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    SPRING_PROFILES_ACTIVE: 'e2e',
    SERVER_PORT: backendPort,
    CORS_ALLOWED_ORIGINS: corsOrigins,
    TEST_DB_URL: e2eDbUrl,
  },
});

const shutdown = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('exit', () => shutdown('SIGTERM'));

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
