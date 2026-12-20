/**
 * DELETE /api/requests/pending — removes all PENDING staff trips from the live API store.
 * Usage: node scripts/purge-pending-trips.mjs [email] [password]
 */
import http from 'http';

const PORT = Number(process.env.PORT || 5000);
const email = process.argv[2] || 'admin@gmail.com';
const password = process.argv[3] || '12345678';

function request(method, path, token, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path,
        method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(payload
            ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
            : {})
        }
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(raw || '{}') });
          } catch {
            resolve({ status: res.statusCode, body: raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

const login = await request('POST', '/api/auth/login', null, { email, password });
if (!login.body?.token) {
  console.error('Login failed:', login.status, login.body);
  process.exit(1);
}

const purge = await request('DELETE', '/api/requests/pending', login.body.token);
console.log('Purge status:', purge.status);
console.log(JSON.stringify(purge.body, null, 2));

const list = await request('GET', '/api/requests', login.body.token);
const rows = list.body?.data || [];
const pending = rows.filter((r) => String(r.status).toUpperCase() === 'PENDING');
console.log('After purge — total requests:', rows.length, 'pending:', pending.length);