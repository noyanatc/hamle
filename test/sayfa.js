// Bir klasördeki ekran görüntülerini tek inceleme sayfasında birleştirir.
// node test/sayfa.js <klasör> <çıktı.png> [desen] [genişlik]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const [dir, out, pat, wd] = process.argv.slice(2);
const W = +wd || 240;
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png') && (!pat || (pat[0] === '!' ? !f.includes(pat.slice(1)) : f.includes(pat)))).sort();
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage({ viewport: { width: Math.min(6, files.length) * (W + 6) + 6, height: 600 } });
  const imgs = files.map((f) => `<figure><img src="data:image/png;base64,${fs.readFileSync(path.join(dir, f)).toString('base64')}"><figcaption>${f}</figcaption></figure>`).join('');
  await p.setContent(`<style>body{margin:0;background:#333;display:flex;flex-wrap:wrap;gap:6px;padding:6px;font:11px sans-serif;color:#fff}figure{margin:0;width:${W}px}img{width:${W}px;display:block}</style>${imgs}`);
  await p.waitForTimeout(300);
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
  console.log(files.length + ' görüntü');
})();
