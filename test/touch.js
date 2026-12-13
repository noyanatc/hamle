// Dokunmatik testi (390x844, görünmez tarayıcı): dokun-seç, yol çiz, haritaya dokun, düşmana dokun, iki parmakla yakınlaştır,
// basılı tutup alan seç, çift dokunuşla takip; Noyan'ın Malazgirt planında savaş öncesi "açık alan" uyarısı.
const path = require('path'), fs = require('fs');
const { open, sleep, root } = require('./_serve');
const out = path.join(root, 'shots'); fs.mkdirSync(out, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails++; };
(async () => {
  const t = await open();
  const { page } = t;
  const ev = (fn, a) => page.evaluate(fn, a);
  const cdp = await page.context().newCDPSession(page);
  const top = async () => (await page.$eval('#cv', (c) => c.getBoundingClientRect().top));
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p[0], y: p[1], id: i, radiusX: 4, radiusY: 4, force: 1 })) });
  const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await sleep(60); await touch('touchEnd', []); await sleep(120); };
  const unitPt = async (id, side) => { const p = await ev(([id, side]) => Hamle.UI.debug.unitScreen(id, side), [id, side || 0]); const tp = await top(); return [p.x, p.y + tp]; };
  try {
    await sleep(800);
    await ev(() => { const b = document.querySelector('#modal [data-a=x]'); if (b) b.click(); });
    // --- 1) Noyan'ın planı: açık alanda pusu uyarısı savaştan önce
    await ev(() => { const L = Hamle.LEVELS.find((x) => x.id === 'malazgirt'); Hamle.UI.debug.plan('malazgirt', L.noyanPlan); Hamle.UI.debug.select(['sol']); });
    await sleep(1200);
    const infoWarn = await ev(() => document.querySelector('.cmd .info').textContent);
    ok(infoWarn.includes('açık alan'), 'planlamada seçili birlik için açık alan uyarısı görünüyor');
    await page.screenshot({ path: path.join(out, 't1-noyan-plan.png') });
    await ev(() => document.querySelector('[data-a=go]').click());
    await sleep(700);
    const modalTxt = await ev(() => document.querySelector('#modal').textContent);
    ok(modalTxt.includes('Burası açık alan, düşman seni görür; tepe ya da ormanın arkasına çek.'), 'Savaşı başlat → "Burası açık alan…" uyarısı savaş başlamadan çıkıyor');
    ok(/Sol kanat.*Sağ kanat|Sağ kanat.*Sol kanat/.test(modalTxt), 'uyarıda açıkta kalan iki kanat adıyla yazıyor');
    await page.screenshot({ path: path.join(out, 't2-noyan-uyari.png') });
    await ev(() => document.querySelector('#modal [data-a=go]').click());
    await sleep(800);
    ok(await ev(() => Hamle.UI.debug.screen() === 'battle'), '"Yine de başlat" ile savaş başlıyor');
    // --- 2) duraklat (dokunarak)
    const pz = await page.$eval('[data-a=pause]', (b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await tap(pz[0], pz[1]);
    ok(await ev(() => Hamle.UI.debug.state().battle.paused), '‖ düğmesine dokununca savaş duraklıyor');
    // --- 3) birliğe dokun → seçilir
    let p = await unitPt('gulam');
    await tap(p[0], p[1]);
    ok((await ev(() => Hamle.UI.debug.state().sel.join(','))) === 'gulam', 'birliğe dokununca seçiliyor (Gulamlar)');
    // --- 4) seçili birlikten yol çiz
    await touch('touchStart', [p]);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', [[p[0] + i * 14, p[1] - i * 22]]); await sleep(25); }
    await touch('touchEnd', []); await sleep(200);
    const pend = await ev(() => { const u = Hamle.UI.debug.state().battle.S.units.find((x) => x.side === 0 && x.id === 'gulam'); const o = u.pending && u.pending[u.pending.length - 1]; return o && o.o; });
    ok(pend && pend.type === 'move' && pend.pts.length >= 2, `parmakla yol çizilince birlik o yolu izliyor (${pend ? pend.pts.length : 0} nokta)`);
    await page.screenshot({ path: path.join(out, 't3-yol.png') });
    // --- 5) haritaya dokun → git
    p = await unitPt('alparslan');
    await tap(p[0], p[1]);
    await tap(p[0] - 60, p[1] - 80);
    const o2 = await ev(() => { const u = Hamle.UI.debug.state().battle.S.units.find((x) => x.side === 0 && x.id === 'alparslan'); return (u.pending && u.pending.length ? u.pending[u.pending.length - 1].o : u.order); });
    ok(o2 && o2.type === 'move' && o2.pts.length === 1, 'boş haritaya dokununca seçili birlik oraya gidiyor');
    // --- 6) düşmana dokun → saldır
    p = await unitPt('gulam'); await tap(p[0], p[1]);
    const e = await unitPt('romanos', 1);
    await tap(e[0], e[1]);
    const o3 = await ev(() => { const u = Hamle.UI.debug.state().battle.S.units.find((x) => x.side === 0 && x.id === 'gulam'); const q = u.pending[u.pending.length - 1]; return q && q.o; });
    ok(o3 && o3.type === 'attack' && o3.target === 'romanos', 'düşmana dokununca seçili birlik ona saldırıyor');
    // --- 7) iki parmakla yakınlaştır
    const d0 = await ev(() => Hamle.UI.debug.cam().d);
    const c = [195, 420 + (await top()) - 100];
    await touch('touchStart', [[c[0] - 30, c[1]], [c[0] + 30, c[1]]]);
    for (let i = 1; i <= 10; i++) { await touch('touchMove', [[c[0] - 30 - i * 9, c[1]], [c[0] + 30 + i * 9, c[1]]]); await sleep(20); }
    await touch('touchEnd', []); await sleep(150);
    const d1 = await ev(() => Hamle.UI.debug.cam().d);
    ok(d1 < d0 * 0.7, `iki parmakla açınca yakınlaşıyor (uzaklık ${d0.toFixed(0)} → ${d1.toFixed(0)})`);
    await page.screenshot({ path: path.join(out, 't4-yakin.png') });
    // döndür
    const y0 = await ev(() => Hamle.UI.debug.cam().yaw);
    await touch('touchStart', [[c[0] - 60, c[1]], [c[0] + 60, c[1]]]);
    for (let i = 1; i <= 8; i++) { const a = i * 0.08; await touch('touchMove', [[c[0] - 60 * Math.cos(a), c[1] - 60 * Math.sin(a)], [c[0] + 60 * Math.cos(a), c[1] + 60 * Math.sin(a)]]); await sleep(20); }
    await touch('touchEnd', []); await sleep(100);
    const y1 = await ev(() => Hamle.UI.debug.cam().yaw);
    ok(Math.abs(y1 - y0) > 0.3, 'iki parmakla çevirince kamera dönüyor');
    // eğ
    const p0 = await ev(() => Hamle.UI.debug.cam().pitch);
    await touch('touchStart', [[c[0] - 50, c[1]], [c[0] + 50, c[1]]]);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', [[c[0] - 50, c[1] + i * 10], [c[0] + 50, c[1] + i * 10]]); await sleep(20); }
    await touch('touchEnd', []); await sleep(100);
    const p1 = await ev(() => Hamle.UI.debug.cam().pitch);
    ok(Math.abs(p1 - p0) > 0.2, 'iki parmağı birlikte kaydırınca kamera eğiliyor');
    // Kuşbakışı
    await ev(() => document.querySelector('[data-f=bird]').click()); await sleep(900);
    ok(await ev(() => Hamle.UI.debug.cam().pitch > 1.4), 'Kuşbakışı düğmesi tüm alanı yukarıdan gösteriyor');
    await page.screenshot({ path: path.join(out, 't5-kusbakisi.png') });
    // --- 8) basılı tut + kaydır → alan seçimi
    await ev(() => { Hamle.UI.debug.select([]); Hamle.R.resetView(); }); await sleep(900);
    const a = await unitPt('sol'), b = await unitPt('gulam');
    const x0 = Math.min(a[0], b[0]) - 45, y0b = Math.min(a[1], b[1]) - 40, x1 = Math.max(a[0], b[0]) + 45, y1b = Math.max(a[1], b[1]) + 40;
    await touch('touchStart', [[x0, y0b]]); await sleep(600);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', [[x0 + (x1 - x0) * i / 6, y0b + (y1b - y0b) * i / 6]]); await sleep(25); }
    await page.screenshot({ path: path.join(out, 't6-alan.png') });
    await touch('touchEnd', []); await sleep(200);
    const sel = await ev(() => Hamle.UI.debug.state().sel.slice().sort().join(','));
    ok(sel.includes('gulam') && sel.split(',').length >= 2, `basılı tutup kaydırınca birden çok birlik seçiliyor (${sel})`);
    // --- 9) çift dokunuş → takip
    p = await unitPt('alparslan');
    console.log('  alparslan ekran', p.map(Math.round).join(','), 'isabet:', await ev(([x, y]) => { const r = document.querySelector('#cv').getBoundingClientRect(); const u = Hamle.R.hitUnit(Hamle.UI.debug.state().battle.S, x, y - r.top, 0); return u && u.id; }, p));
    await ev(([x, y]) => { const cv = document.querySelector('#cv'); for (let k = 0; k < 2; k++) { const o = { pointerId: 7 + k, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true }; cv.dispatchEvent(new PointerEvent('pointerdown', o)); cv.dispatchEvent(new PointerEvent('pointerup', o)); } }, p); await sleep(150);
    console.log('  sel', await ev(() => Hamle.UI.debug.state().sel.join(',')));
    ok(await ev(() => Hamle.UI.debug.cam().follow === '0:alparslan'), 'birliğe çift dokununca kamera onu izliyor');
    // --- 10) grup düğmeleri ve emir çubuğu
    await ev(() => document.querySelector('[data-g=cav]').click());
    const cav = await ev(() => Hamle.UI.debug.state().sel.length);
    ok(cav >= 3, `"Süvariler" düğmesi atlıları seçiyor (${cav})`);
    await ev(() => document.querySelector('[data-o=ambush]').click()); await sleep(200);
    const toastTxt = await ev(() => document.querySelector('#toasts').textContent);
    ok(toastTxt.includes('Burası açık alan'), 'savaşta açıkta "Pusuda Bekle" deyince uyarı çıkıyor (sessiz kural yok)');
    await page.screenshot({ path: path.join(out, 't7-pusu-uyari.png') });
  } catch (e) { console.log('HATA', e.stack); fails++; }
  const errs = [...new Set(t.errors)].filter((x) => !/Blit feedback/.test(x));
  console.log(errs.length ? 'KONSOL:\n' + errs.join('\n') : 'konsol hatası yok');
  console.log(fails ? `BAŞARISIZ: ${fails}` : 'TÜMÜ GEÇTİ');
  await t.close();
  process.exit(fails ? 1 : 0);
})();
