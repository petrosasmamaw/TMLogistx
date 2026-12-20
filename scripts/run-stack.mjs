/**
 * Start API + web portal + Expo web + two phone emulator windows (separate Chrome profiles).
 */
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';

function waitForUrl(url, label, maxMs = 120000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) {
          console.log(`[run-stack] ${label} ready at ${url}`);
          resolve();
        } else setTimeout(tick, 800);
      });
      req.on('error', () => {
        if (Date.now() - start > maxMs) reject(new Error(`${label} timeout`));
        else setTimeout(tick, 800);
      });
      req.setTimeout(2000, () => {
        req.destroy();
        if (Date.now() - start > maxMs) reject(new Error(`${label} timeout`));
        else setTimeout(tick, 800);
      });
    };
    tick();
  });
}

function run(name, cwd, command, args, extraEnv = {}) {
  const child = spawn(command, args, {
    cwd,
    shell: isWin,
    stdio: 'inherit',
    env: { ...process.env, BROWSER: 'none', ...extraEnv },
  });
  child.on('exit', (code) => {
    if (code && code !== 0) console.error(`[run-stack] ${name} exited ${code}`);
  });
  return child;
}

console.log('[run-stack] Starting TMLogistx: server :5000, web :5173, mobile web :8081, phones :8082 & :8083\n');

run('server', path.join(root, 'server'), 'npm', ['run', 'dev']);
run('web-app', path.join(root, 'web-app'), 'npm', ['run', 'dev']);
run('mobile-web', path.join(root, 'mobile-app'), 'npm', ['run', 'dev:web']);

try {
  await waitForUrl('http://127.0.0.1:5000/api/health', 'API');
} catch {
  console.warn('[run-stack] API health check slow — continuing…');
}

await waitForUrl('http://127.0.0.1:5173/', 'Web app');
await waitForUrl('http://127.0.0.1:8081/', 'Expo web', 300000);

const mobileDir = path.join(root, 'mobile-app');
spawn('node', ['scripts/phone-preview.cjs', '--slot=1'], { cwd: mobileDir, shell: isWin, detached: true, stdio: 'ignore' }).unref();
spawn('node', ['scripts/phone-preview.cjs', '--slot=2'], { cwd: mobileDir, shell: isWin, detached: true, stdio: 'ignore' }).unref();

console.log('\n[run-stack] All services running.');
console.log('  Web portal:  http://localhost:5173');
console.log('  API:         http://localhost:5000/api');
console.log('  Phone A:     http://localhost:8082/phone.html  (e.g. staff test2@gmail.com)');
console.log('  Phone B:     http://localhost:8083/phone.html  (e.g. driver test3@gmail.com)');
console.log('\nPress Ctrl+C to stop this orchestrator (child servers keep running in their terminals).\n');

await new Promise(() => {});