// v2 ile v3'ü aynı anlarda yan yana çeker: node test/karsilastir.js
// v2, git etiketi v2'den açılan C:\Hamle\_v2 çalışma ağacından sunulur.
const { open, sleep, root } = require('./_serve');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const OUT = path.join(root, 'shots', 'karsilastirma');
const VP = { width: 430, height: 932 };
const MOMENTS = [['menu', null], ['acilis', 6], ['taciz', 'harass'], ['hilal', 'ambush'], ['son', 'end']];
async function run(ver) {
  const o = await open({ viewport: VP, root: ver === 'v2' ? path.join(root, '_v2') : root });
  const p = o.page;
  const snap = (n) => p.screenshot({ path: path.join(OUT, `${ver}_${n}.png`) });
  if (ver === 'v2') {
    await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.debug, null, { timeout: 60000 });
    await sleep(2500);
    await p.evaluate(() => { try { Hamle.UI.debug.menu(); } catch (e) { /* */ } }); await sleep(1500); await snap('menu');
    await p.evaluate(() => Hamle.UI.debug.intro('malazgirt')); await sleep(2500); await snap('acilis');
    await p.evaluate(() => Hamle.UI.debug.plan('malazgirt')); await sleep(800);
    await p.evaluate(() => Hamle.UI.debug.commander()); await sleep(800);
  } else {
    await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
    await sleep(2500); await snap('menu');
    await p.evaluate(() => Hamle.UI.intro()); await sleep(6500); await snap('acilis');
    await p.evaluate(() => { Hamle.UI.deploy(true); Hamle.UI.startBattle(true); });
  }
  const S = () => p.evaluate((v) => { const S = v === 'v2' ? (Hamle.UI.debug.state().battle || {}).S : Hamle.UI.sim(); if (!S) return null; return { t: S.t, ended: S.ended, harass: S.trig && S.trig.harass, amb: (S.marks.ambush || 0) }; }, ver);
  let got = {};
  const t0 = Date.now();
  while (Date.now() - t0 < 360000) {
    await sleep(250);
    const s = await S(); if (!s) continue;
    if (!got.taciz && ((s.harass != null && s.t > s.harass + 4) || (ver === 'v2' && s.t > 7))) { got.taciz = 1; await snap('taciz'); console.log(ver, 'taciz t=', s.t.toFixed(1)); }
    if (!got.hilal && s.amb >= 1) { await sleep(ver === 'v3' ? 1800 : 1200); got.hilal = 1; await snap('hilal'); console.log(ver, 'hilal'); }
    if (s.ended) { await sleep(ver === 'v3' ? 2600 : 2500); await snap('son'); console.log(ver, 'son t=', s.t.toFixed(1)); break; }
  }
  if (o.errors.length) console.log(ver, o.errors.slice(0, 5).join('\n'));
  await o.close();
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await run('v2'); await run('v3');
  for (const [n] of MOMENTS) {
    const a = path.join(OUT, `v2_${n}.png`), b = path.join(OUT, `v3_${n}.png`);
    if (!fs.existsSync(a) || !fs.existsSync(b)) { console.log('eksik', n); continue; }
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', a, '-i', b, '-filter_complex', '[0:v][1:v]hstack=inputs=2', path.join(OUT, `yan_yana_${n}.png`)]);
  }
  console.log('bitti', OUT);
})().catch((e) => { console.error(e); process.exit(1); });
