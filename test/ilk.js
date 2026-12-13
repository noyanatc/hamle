// HAMLE 4 — "ilk kez açan oyuncu" testi: temiz depolama ile fragman → menü → Malazgirt rehberi → zafer → rütbe töreni → Ayn Calut açılır.
// node test/ilk.js [genişlik] [yükseklik] [klasör]   (video + her 5 sn bir kare: klasör/kare_*.png)
const { open, sleep } = require('./_serve');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const w = +process.argv[2] || 430, h = +process.argv[3] || 932, dir = process.argv[4] || 'shots/ilk';
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/\.(png|webm)$/.test(f)) fs.unlinkSync(path.join(dir, f));
  const o = await open({ viewport: { width: w, height: h }, video: dir, dpr: 2 });
  const p = o.page, t0 = Date.now();
  const T = () => ((Date.now() - t0) / 1000).toFixed(1);
  const log = (...a) => console.log(`[${T()}s]`, ...a);
  const fail = [];
  const check = (ok, msg) => { log((ok ? 'GEÇTİ ' : 'KALDI ') + msg); if (!ok) fail.push(msg); };
  let n = 0;
  const shot = async (name) => { await p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}_${name}.png`) }); };
  const S = () => p.evaluate(() => { const s = Hamle.UI.state(); const S = Hamle.UI.sim(); return Object.assign(s, { marks: Object.assign({}, S.marks), P: Hamle.UI.P }); });
  const scr = (id, sd) => p.evaluate(([i, s]) => Hamle.UI.screenOf(i, s), [id, sd || 0]);
  const at = (x, y) => p.evaluate(([a, b]) => Hamle.UI.screenAt(a, b), [x, y]);
  async function drag(from, to, steps) {
    steps = steps || 18;
    await p.mouse.move(from.x, from.y); await p.mouse.down();
    for (let i = 1; i <= steps; i++) { await p.mouse.move(from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps); await sleep(20); }
    await p.mouse.up();
  }
  async function cmd(uid, ord) {
    await p.click(`.chip[data-u=${uid}]`); await sleep(500);
    try { await p.click(`.ro[data-o=${ord}]`, { timeout: 3000 }); } catch (e) { log('radyal kapandı, tekrar'); await sleep(600); await p.click(`.chip[data-u=${uid}]`); await sleep(600); await p.click(`.ro[data-o=${ord}]`, { timeout: 3000 }); }
    log('emir', uid, ord);
  }

  // 1) fragman
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && ['trailer', 'menu'].includes(Hamle.UI.state().mode), null, { timeout: 90000 });
  check((await S()).mode === 'trailer', 'ilk açılışta fragman oynuyor');
  await sleep(2500); await shot('fragman_cannae'); await sleep(5000); await shot('fragman_hattin'); await sleep(5000); await shot('fragman_austerlitz');
  await sleep(5200); await shot('fragman_son');
  await p.waitForFunction(() => Hamle.UI.state().mode === 'menu', null, { timeout: 15000 });
  log('menü'); await sleep(1500); await shot('menu');
  const menuInfo = await p.evaluate(() => ({ cards: [...document.querySelectorAll('.card')].map((c) => c.dataset.id + (c.classList.contains('open') ? '+' : '-')), rank: document.querySelector('.rt').textContent, diff: document.querySelector('.seg .on').textContent }));
  log(JSON.stringify(menuInfo));
  check(menuInfo.cards.join(',') === 'gaugamela-,cannae-,malazgirt+,hattin-,ayncalut-,azincourt-,mohac-,austerlitz-', 'yalnız Malazgirt açık, sıra kronolojik');
  check(menuInfo.diff === 'Kolay', 'varsayılan zorluk Kolay');

  // 2) Malazgirt: açılış sineması → rehberli savaş
  await p.click('[data-play=malazgirt]'); log('Oyna');
  for (let i = 0; i < 4; i++) { await sleep(5000); await shot('acilis' + i); }
  await p.waitForFunction(() => Hamle.UI.state().mode === 'battle', null, { timeout: 30000 });
  log('savaş (rehber)');
  const did = {};
  while (true) {
    await sleep(350);
    const s = await S();
    if (s.mode === 'result' || s.ended) break;
    if ((Date.now() - t0) / 1000 > 480) { log('ZAMAN AŞIMI'); fail.push('zaman aşımı'); break; }
    if (!s.tut) { if (!did.free) { did.free = 1; log('rehber bitti, t', s.t.toFixed(1)); } continue; }
    if (!s.tut.active || s.cine || did[s.tut.i]) continue;
    did[s.tut.i] = 1;
    await sleep(1100);
    await shot('rehber' + s.tut.i);
    const txt = await p.evaluate(() => document.querySelector('#tut p').textContent);
    log('rehber adım', s.tut.i, '·', txt, '· sim t', s.t.toFixed(1));
    switch (s.tut.i) {
      case 0: await p.click('.chip[data-u=sol]'); break;
      case 1: await drag(await scr('sol'), await at(110, 900)); break;
      case 2: await drag(await scr('sag'), await at(890, 900)); break;
      case 3: await p.click('#top [data-a=pause]'); break;
      case 4: await sleep(800); await p.click('#top [data-a=pause]'); break;
      case 6: await cmd('alparslan', 'skirmish'); break;
      case 7: await cmd('alparslan', 'feint'); break;
      case 8: await cmd('gulam', 'charge'); break;
      default: if (s.tut.i >= 5) await sleep(4000);
    }
    await sleep(500);
    const s2 = await S();
    if (s2.tut && s2.tut.i === s.tut.i && s2.tut.active) { log('adım geçmedi, tekrar'); did[s.tut.i] = 0; }
  }
  const s = await S();
  log('sonuç', JSON.stringify(s.result));
  check(s.result && s.result.win, 'ilk denemede Malazgirt zaferi (Kolay, rehberle)');
  await sleep(2600); await shot('zafer');
  await sleep(1300);
  const rankVis = await p.evaluate(() => !document.querySelector('#rankUp').hidden && document.querySelector('#rankUp h2').textContent);
  check(rankVis === 'Er', 'rütbe töreni: Er');
  await sleep(600); await shot('rutbe');
  await p.waitForSelector('#sheet:not([hidden]) .res', { timeout: 8000 });
  await sleep(800); await shot('sonuc');
  const unl = await p.evaluate(() => (document.querySelector('.res .unl') || {}).textContent || '');
  check(/Ayn Calut/.test(unl), 'sonuçta "Ayn Calut açıldı" yazıyor');
  check(s.P.tutDone === true, 'rehber bitti olarak kaydedildi');
  await p.click('#sheet [data-a=menu]'); await sleep(1500); await shot('menu2');
  const m2 = await p.evaluate(() => ({ ayn: document.querySelector('.card[data-id=ayncalut]').classList.contains('open'), rk: document.querySelectorAll('.rk.on').length }));
  check(m2.ayn, 'menüde Ayn Calut açık');
  check(m2.rk === 1, 'rütbe merdiveninde 1 basamak altın');
  if (o.errors.length) { log('HATALAR:\n' + o.errors.slice(0, 20).join('\n')); fail.push('konsol hatası'); }
  const vid = await p.video().path();
  await o.close();
  try { execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', vid, '-vf', 'fps=1/5', path.join(dir, 'kare_%03d.png')]); } catch (e) { log('ffmpeg', e.message); }
  log('video', vid);
  log(fail.length ? 'BAŞARISIZ: ' + fail.join(' | ') : 'TÜMÜ GEÇTİ');
  process.exit(fail.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
