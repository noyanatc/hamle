// Ekran görüntülerini yan yana birleştirip tek bir inceleme sayfası yapar.
// Kullanım: node test/contact.js çıktıAdı desen1 desen2 ...
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const dir = path.join(__dirname, '..', 'shots');
const [outName, ...pats] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png') && !f.startsWith('_') && pats.some((p) => f.includes(p))).sort();
(async () => {
  const b = await chromium.launch({ headless: true });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const imgs = files.map((f) => `<figure><img src="data:image/png;base64,${fs.readFileSync(path.join(dir, f)).toString('base64')}"><figcaption>${f}</figcaption></figure>`).join('');
  await p.setContent(`<style>body{margin:0;background:#333;display:flex;flex-wrap:wrap;gap:6px;padding:6px;font:12px sans-serif;color:#fff}figure{margin:0;width:390px}img{width:390px;display:block}</style>${imgs}`);
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(dir, '_' + outName + '.png'), fullPage: true });
  await b.close();
  console.log(files.length + ' görüntü');
})();
