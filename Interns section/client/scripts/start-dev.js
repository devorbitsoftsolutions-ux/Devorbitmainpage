import { spawn } from 'child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const vite = spawn('npx', ['vite'], { cwd: root, stdio: 'inherit' });
vite.on('error', err => console.error('vite failed:', err.message));

process.on('SIGINT',  () => process.exit());
process.on('SIGTERM', () => process.exit());
