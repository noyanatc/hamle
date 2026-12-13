// Hızlı duman testi: menü, plan, savaş ortası; hata var mı, ekran boş mu?
const path = require('path'), fs = require('fs');
const { open, sleep, root } = require('./_serve');
const out = path.join(root, 'shots'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const t = await open();
  const { page } = t;
  try {
    await sleep(800);
    await page.evaluate(() => { const b = document.querySelector('#modal [data-a=x]'); if (b) b.click(); });
    await sleep(300);
    await page.screenshot({ path: path.join(out, 's-menu.png') });
    const id = process.argv[2] || 'malazgirt';
    await page.evaluate((id) => Hamle.UI.debug.plan(id), id);
    await sleep(1500);
    await page.screenshot({ path: path.join(out, 's-plan.png') });
    await page.evaluate(() => Hamle.UI.debug.commander());
    await page.evaluate(() => Hamle.UI.debug.advance(12));
    await sleep(1500);
    await page.screenshot({ path: path.join(out, 's-savas.png') });
    const info = await page.evaluate(() => ({ q: Hamle.R.quality, cam: Hamle.UI.debug.cam(), scr: Hamle.UI.debug.screen() }));
    console.log(JSON.stringify(info));
  } catch (e) { console.log('HATA', e.message); }
  console.log(t.errors.length ? t.errors.join('\n') : 'hata yok');
  await t.close();
})();
