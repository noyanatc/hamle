// HAMLE 3 — tam oyun testi: 430x932'de menüden sonuca kadar gerçek dokunuşlarla Malazgirt'i oynar, video kaydeder.
// node test/oyna.js [genişlik] [yükseklik] [klasör]
const { open, sleep } = require('./_serve');
const fs = require('fs'), path = require('path');
(async () => {
  const w = +process.argv[2] || 430, h = +process.argv[3] || 932, dir = process.argv[4] || 'shots/oyun';
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/\.(png|webm)$/.test(f)) fs.unlinkSync(path.join(dir, f));
  const o = await open({ viewport: { width: w, height: h }, video: dir, dpr: 2 });
  const p = o.page, t0 = Date.now();
  const T = () => ((Date.now() - t0) / 1000).toFixed(1);
  const log = (...a) => console.log(`[${T()}s]`, ...a);
  const fps = [];
  let n = 0;
  const shot = async (name) => { await p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}_${name}.png`) }); };
  const st = () => p.evaluate(() => { const s = Hamle.UI.state(); const S = Hamle.UI.sim(); const u = (id, sd) => { const x = S.units.find((v) => v.id === id && v.side === sd); return x ? { x: x.x, y: x.y, st: x.state, men: x.men } : null; };
    return { mode: s.mode, t: S.t, fps: s.fps, cine: s.cine, ended: S.ended, res: s.result && { win: s.result.win, reason: s.result.reason, loss: s.result.loss, tactic: s.result.tactic, stars: s.result.stars },
      rom: u('romanos', 1), trig: Object.assign({}, S.trig || {}), marks: Object.assign({}, S.marks), rally: S.log.some((e) => e.kind === 'rally' && e.u === 'alparslan'), feint: S.log.some((e) => e.kind === 'feint' && e.u === 'alparslan') }; });
  const scr = (id, sd) => p.evaluate(([i, s]) => Hamle.UI.screenOf(i, s), [id, sd || 0]);
  const at = (x, y) => p.evaluate(([a, b]) => Hamle.UI.screenAt(a, b), [x, y]);
  async function drag(from, to, steps) {
    await p.mouse.move(from.x, from.y); await p.mouse.down();
    for (let i = 1; i <= (steps || 14); i++) { await p.mouse.move(from.x + (to.x - from.x) * i / (steps || 14), from.y + (to.y - from.y) * i / (steps || 14)); await sleep(16); }
    await p.mouse.up();
  }
  async function cmd(uid, ord) {
    await p.click(`.chip[data-u=${uid}]`); await sleep(350);
    try { await p.click(`.ro[data-o=${ord}]`, { timeout: 4000 }); } catch (e) { log('radyal kapandı, tekrar', uid, ord); await sleep(1500); await p.click(`.chip[data-u=${uid}]`); await sleep(350); await p.click(`.ro[data-o=${ord}]`, { timeout: 4000 }); }
    await sleep(200);
    log('emir', uid, ord);
  }

  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
  log('menü açıldı'); await sleep(3000); await shot('menu');
  await p.click('.play'); log('Oyna');
  for (let i = 0; i < 4; i++) { await sleep(5000); await shot('acilis' + i); }
  await p.waitForFunction(() => Hamle.UI.state().mode === 'deploy', null, { timeout: 30000 });
  log('hazırlık'); await sleep(2500); await shot('hazirlik');
  // yerleştir: kanatlar tepelere, gulam sola-geriye, Alp Arslan öne
  const moves = [['sol', 110, 905], ['sag', 890, 905], ['gulam', 330, 1180], ['alparslan', 500, 980]];
  for (const [id, x, y] of moves) { const a = await scr(id); const b = await at(x, y); await drag(a, b); await sleep(450); log('yerleştirildi', id); }
  await shot('yerlesim');
  await cmd('sol', 'ambush'); await sleep(900);
  await p.click('.chip[data-u=sag]'); await sleep(450); await shot('radyal'); await p.click('.ro[data-o=ambush]'); log('emir sag ambush');
  await sleep(1500); await shot('pusu_hazir');
  await p.click('[data-a=go]'); log('Savaş başladı');
  const done = {}; let lastShot = Date.now(), pauseDone = false;
  while (true) {
    await sleep(400);
    const s = await st();
    fps.push(s.fps);
    if (s.mode === 'result' || s.ended) break;
    if (s.cine) continue;
    if (!done.harass && s.rom && (s.rom.y > 400 || s.t > 24)) { done.harass = s.t; await cmd('alparslan', 'skirmish'); }
    if (done.harass && !done.feint && s.t > done.harass + 13) { done.feint = s.t; await cmd('alparslan', 'feint'); }
    if (done.feint && !done.skir2 && s.rally) { done.skir2 = s.t; await cmd('alparslan', 'skirmish'); }
    if (done.feint && !done.gulam && (s.marks.ambush || 0) >= 1 && s.t > done.feint + 6) { done.gulam = s.t; await cmd('gulam', 'charge'); }
    if (!pauseDone && s.t > 8) { pauseDone = true; await p.click('[data-a=pause]'); await sleep(700); await shot('duraklat'); await p.click('[data-a=pause]'); log('duraklat/devam'); }
    if (Date.now() - lastShot > 10000) { lastShot = Date.now(); await shot('savas_t' + Math.round(s.t)); }
    if ((Date.now() - t0) / 1000 > 420) { log('ZAMAN AŞIMI'); break; }
  }
  const s = await st();
  log('sonuç', JSON.stringify(s.res), 'sim t', s.t.toFixed(1));
  await sleep(3500); await shot('sonuc');
  try { await p.click('[data-a=hist]'); await sleep(1200); await shot('tarih'); } catch (e) { log('tarih düğmesi yok'); }
  const f = fps.filter((x) => x > 0);
  log('FPS ort', (f.reduce((a, b) => a + b, 0) / f.length).toFixed(1), 'min', Math.min(...f).toFixed(1));
  if (o.errors.length) log('HATALAR:\n' + o.errors.slice(0, 20).join('\n'));
  const vid = await p.video().path();
  await o.close();
  log('video', vid);
})().catch((e) => { console.error(e); process.exit(1); });
