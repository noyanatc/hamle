// HAMLE 4 — Ayn Calut oyun testi: Malazgirt kazanılmış kayıtla menüden Ayn Calut'u gerçek dokunuşlarla oynar, video + 5 sn'lik kareler.
// node test/ayn.js [genişlik] [yükseklik] [klasör] [zorluk]
const { open, sleep } = require('./_serve');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const w = +process.argv[2] || 430, h = +process.argv[3] || 932, dir = process.argv[4] || 'shots/ayn', diff = process.argv[5] || 'kolay';
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/\.(png|webm)$/.test(f)) fs.unlinkSync(path.join(dir, f));
  const o = await open({ viewport: { width: w, height: h }, video: dir, dpr: 2, hash: '#notrailer' });
  const p = o.page, t0 = Date.now();
  const T = () => ((Date.now() - t0) / 1000).toFixed(1);
  const log = (...a) => console.log(`[${T()}s]`, ...a);
  let n = 0;
  const shot = async (name) => { await p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}_${name}.png`) }); };
  const st = () => p.evaluate(() => { const s = Hamle.UI.state(); const S = Hamle.UI.sim(); const near = (id) => { const u = S.units.find((v) => v.id === id && v.side === 0); let d = 1e9; for (const e of S.units) if (e.side === 1 && e.state === 'ok') d = Math.min(d, Math.hypot(e.x - u.x, e.y - u.y)); return d; };
    return { mode: s.mode, level: s.level, t: S.t, fps: s.fps, cine: s.cine, ended: S.ended, res: s.result && { win: s.result.win, reason: s.result.reason, loss: s.result.loss, tactic: s.result.tactic, stars: s.result.stars }, marks: Object.assign({}, S.marks), warned: !!S.trapWarned, near: near('baybars') }; });
  async function cmd(uid, ord) {
    await p.click(`.chip[data-u=${uid}]`); await sleep(450);
    try { await p.click(`.ro[data-o=${ord}]`, { timeout: 3000 }); } catch (e) { await sleep(900); await p.click(`.chip[data-u=${uid}]`); await sleep(450); await p.click(`.ro[data-o=${ord}]`, { timeout: 3000 }); }
    log('emir', uid, ord);
  }
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
  await p.evaluate((d) => { localStorage.setItem('hamle.v4', JSON.stringify({ sound: true, diff: d, wins: { malazgirt: 1 }, stars: { malazgirt: 2 }, tutDone: true, seenTrailer: true, seenTip: true })); }, diff);
  await p.reload();
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
  await sleep(1500); await shot('menu');
  await p.click('[data-play=ayncalut]'); log('Ayn Calut');
  await sleep(1500); await shot('yukleme');
  for (let i = 0; i < 4; i++) { await sleep(5000); await shot('acilis' + i); }
  await p.waitForFunction(() => Hamle.UI.state().mode === 'deploy', null, { timeout: 40000 });
  log('hazırlık'); await sleep(2500); await shot('hazirlik');
  await p.click('.chip[data-u=kutuz]'); await sleep(500); await shot('radyal'); await p.evaluate(() => Hamle.UI.closeRadial());
  await p.click('[data-a=go]'); log('Savaş');
  const done = {}; let lastShot = Date.now();
  while (true) {
    await sleep(350);
    const s = await st();
    if (s.mode === 'result' || s.ended) break;
    if (s.cine) continue;
    if (!done.sk && s.t > 0.5) { done.sk = s.t; await cmd('baybars', 'skirmish'); }
    if (done.sk && !done.feint && s.near < 320) { done.feint = s.t; await cmd('baybars', 'feint'); }
    if (done.feint && !done.kutuz && (s.marks.ambush || 0) >= 1 && s.t > done.feint + 6) { done.kutuz = s.t; await cmd('kutuz', 'charge'); }
    if (Date.now() - lastShot > 7000) { lastShot = Date.now(); await shot('savas_t' + Math.round(s.t)); }
    if ((Date.now() - t0) / 1000 > 420) { log('ZAMAN AŞIMI'); break; }
  }
  const s = await st();
  log('sonuç', JSON.stringify(s.res), 'sim t', s.t.toFixed(1), 'sezildi', s.warned);
  await sleep(6500); await shot('sonuc');
  try { await p.click('#sheet [data-a=hist]'); await sleep(1200); await shot('tarih'); } catch (e) { log('tarih düğmesi yok'); }
  if (o.errors.length) log('HATALAR:\n' + o.errors.slice(0, 20).join('\n'));
  const vid = await p.video().path();
  await o.close();
  try { execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', vid, '-vf', 'fps=1/5', path.join(dir, 'kare_%03d.png')]); } catch (e) { log('ffmpeg', e.message); }
  log('video', vid);
  process.exit(s.res && s.res.win ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
