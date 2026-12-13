// Model önizleme ekran görüntüsü: node test/onizle.js "<sorgu>" çıktı.png [genişlik] [yükseklik]
const { open } = require('./_serve');
(async () => {
  const q = process.argv[2] || '', out = process.argv[3] || 'shots/onizleme.png';
  const w = +process.argv[4] || 1400, h = +process.argv[5] || 600;
  const o = await open({ hash: '' });
  await o.page.setViewportSize({ width: w, height: h });
  await o.page.goto(o.base + 'test/onizleme.html?' + q);
  await o.page.waitForFunction(() => window.__done, null, { timeout: 60000 });
  await o.page.screenshot({ path: out });
  if (o.errors.length) console.log(o.errors.join('\n'));
  const txt = await o.page.evaluate(() => document.body.innerText);
  if (txt) console.log(txt);
  await o.close();
  console.log('ok', out);
})();
