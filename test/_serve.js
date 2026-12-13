// Test yardımcısı: geçici yerel sunucu + görünmez Chromium (WebGL: SwiftShader). Sunucu ve tarayıcı betik bitince kapanır.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.bin': 'application/octet-stream', '.webmanifest': 'application/manifest+json' };
async function open(opts) {
  opts = opts || {};
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const R = opts.root || root;
    const f = path.join(R, p);
    if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  // Sistemdeki Chrome, görünmez (headless). GPU varsa kullanır; yoksa SwiftShader'a düşer.
  const gl = opts.soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu'];
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: gl.concat(['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']) });
  const vp = opts.viewport || { width: 390, height: 844 };
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: opts.dpr || 2, isMobile: true, hasTouch: true, locale: 'tr-TR', recordVideo: opts.video ? { dir: opts.video, size: vp } : undefined });
  await ctx.addInitScript(() => { window.__hamleTest = true; });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) errors.push(m.type() + ': ' + m.text()); });
  await page.goto(base + (opts.hash || ''));
  const close = async () => { await browser.close(); server.close(); };
  return { page, ctx, browser, base, errors, close };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = { open, sleep, root };
