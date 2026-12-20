/**
 * Phone emulator for Expo web — 1080×2400 frame (412×915 dp @ 2.625x) iframing Metro on :8081.
 * Use two slots for two mobile logins (separate Chrome profiles):
 *   node scripts/phone-preview.cjs --slot=1
 *   node scripts/phone-preview.cjs --slot=2
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const slotArg = process.argv.find((a) => a.startsWith('--slot='));
const slot = slotArg ? Number(slotArg.split('=')[1]) || 1 : Number(process.env.CHROME_SLOT || 1);
const PORT = Number(process.env.PHONE_PORT || (slot === 2 ? 8083 : 8082));
const APP_URL = process.env.PHONE_APP_URL || 'http://localhost:8081';
const LABEL = process.env.PHONE_LABEL || (slot === 2 ? 'TMLogistx mobile · session B' : 'TMLogistx mobile · session A');
const URL = `http://localhost:${PORT}/phone.html`;

const phone = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${LABEL}</title><style>
html,body{margin:0;height:100%;background:#1b1f2a;font-family:system-ui,sans-serif;overflow:hidden}
#wrap{position:absolute;left:50%;top:50%;transform-origin:center;translate:-50% -50%;text-align:center}
#dev{width:412px;height:915px;border-radius:44px;padding:12px;background:#0b1130;box-shadow:0 30px 80px rgba(0,0,0,.5);position:relative}
#dev:before{content:"";position:absolute;top:22px;left:50%;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#000;z-index:2}
iframe{width:412px;height:915px;border:0;border-radius:34px;background:#fff;display:block}
p{color:#8a93a8;font-size:12px;margin:10px 0 0}
</style></head><body><div id="wrap"><div id="dev">
<iframe src="${APP_URL}" allow="clipboard-write; geolocation; camera"></iframe></div><p>${LABEL} · 1080 × 2400</p></div><script>
function fit(){const s=Math.min(1,(innerHeight-30)/(915+24+34),(innerWidth-30)/(412+24));document.getElementById('wrap').style.transform='scale('+s+')'}
addEventListener('resize',fit);fit();
</script></body></html>`;

function openChrome() {
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
  ].filter(Boolean);
  const chrome = candidates.find((c) => fs.existsSync(c));
  if (!chrome) {
    console.log(`[TMLogistx phone] Chrome not found; open ${URL}`);
    return;
  }
  const profile = path.join(__dirname, '..', '.tool', `chrome-preview-${slot}`);
  fs.mkdirSync(profile, { recursive: true });
  spawn(
    chrome,
    [`--user-data-dir=${profile}`, `--app=${URL}`, '--window-size=480,1040', '--no-first-run', '--no-default-browser-check'],
    { detached: true, stdio: 'ignore' }
  ).unref();
}

const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url.startsWith('/phone.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(phone);
  }
  res.writeHead(404);
  res.end();
});

server.on('error', (e) => {
  console.error(`[TMLogistx phone slot ${slot}] ${e.message}`);
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`[TMLogistx phone slot ${slot}] ${URL} → ${APP_URL}`);
  if (!process.argv.includes('--no-open')) openChrome();
});