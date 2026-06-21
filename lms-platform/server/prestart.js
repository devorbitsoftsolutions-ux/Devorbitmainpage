import { createServer } from 'net';
import { exec } from 'child_process';

const PORT = parseInt(process.env.PORT || '5000');
const HOST = '0.0.0.0';

function isPortFree(port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') resolve(false);
      else resolve(true);
    });
    server.once('listening', () => {
      server.close();
      resolve(true);
    });
    server.listen(port, HOST);
  });
}

function killProcessOnPort(port) {
  return new Promise((resolve) => {
    const cmd = process.platform === 'win32'
      ? `netstat -ano | findstr :${port} | findstr LISTENING`
      : `lsof -ti:${port} 2>/dev/null`;

    exec(cmd, (error, stdout) => {
      if (error || !stdout.trim()) {
        resolve(false);
        return;
      }
      const pids = stdout.trim().split('\n').map(l => l.trim()).filter(Boolean);
      for (const pid of pids) {
        try {
          process.kill(parseInt(pid), 'SIGTERM');
          console.log(`Killed process ${pid} on port ${port}`);
        } catch { /* already dead */ }
      }
      // Wait for port release
      setTimeout(() => resolve(true), 500);
    });
  });
}

const free = await isPortFree(PORT);
if (!free) {
  console.log(`Port ${PORT} is in use. Attempting to free it...`);
  await killProcessOnPort(PORT);
}

process.exit(0);
