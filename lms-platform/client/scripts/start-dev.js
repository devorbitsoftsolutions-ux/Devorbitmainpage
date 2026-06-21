import { spawn, execSync } from 'child_process';
import { createServer } from 'net';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

function portFree(port) {
  return new Promise(resolve => {
    const srv = createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => { srv.close(); resolve(true); });
    srv.listen(port, '127.0.0.1');
  });
}

function killOnPort(port) {
  try {
    const pid = execSync(`lsof -ti :${port} 2>/dev/null`, { encoding: 'utf-8' }).trim();
    if (pid) {
      execSync(`kill -9 ${pid} 2>/dev/null`, { stdio: 'ignore' });
      console.log(`[cleanup] killed stale process on port ${port} (PID ${pid})`);
    }
  } catch {}
}

function findNpx() {
  try {
    return execSync('which npx', { encoding: 'utf-8' }).trim();
  } catch {
    return 'npx';
  }
}

async function start() {
  const npx = findNpx();
  const services = [
    { name: 'vite',     cmd: npx,  args: ['vite'],                                          cwd: root },
    { name: 'applicant',cmd: 'node',args: [resolve(root, '../../applicant-portal/server.js')],cwd: root },
  ];

  const ports = [5173, 4580];

  // Kill stale processes before checking ports
  for (const port of ports) killOnPort(port);

  const portStatus = await Promise.all(ports.map(portFree));

  for (let i = 0; i < services.length; i++) {
    if (!portStatus[i]) {
      console.log(`[${services[i].name}] port ${ports[i]} is in use — skipping`);
      continue;
    }
    const s = services[i];
    const proc = spawn(s.cmd, s.args, { cwd: s.cwd, stdio: 'inherit' });
    proc.on('error', err => console.error(`[${s.name}] failed:`, err.message));
    proc.on('exit', code => {
      if (code !== null && code !== 0) console.log(`[${s.name}] exited with code ${code}`);
    });
  }

  process.on('SIGINT',  () => process.exit());
  process.on('SIGTERM', () => process.exit());
}

start().catch(err => { console.error(err); process.exit(1); });
