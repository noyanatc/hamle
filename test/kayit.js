// Blender ara videoları için kayıt: sahnenin sabit geometrisi + kamera yolu + her askerin her karedeki konumu ve animasyon satırı.
// node test/kayit.js <cekim> [fps]     cekim: malazgirt | ayncalut | fragman
// Çıktı: araclar/sinema/<cekim>/ (static_<n>.json/.bin, kareler.bin, kareler.json)
const { open, sleep, root } = require('./_serve');
const fs = require('fs'), path = require('path');
const shot = process.argv[2] || 'malazgirt', FPS = +process.argv[3] || 24;
const out = path.join(root, 'araclar', 'sinema', shot);
fs.mkdirSync(out, { recursive: true });

// sayfada: sabit sahneyi (W.lvl) çıkar
const DUMP = () => {
  const H = Hamle, W = H.World, T = THREE;
  const items = [], bufs = []; let off = 0;
  const put = (arr) => { if (!arr) return null; const a = arr instanceof Float32Array || arr instanceof Uint32Array || arr instanceof Uint16Array ? arr : new Float32Array(arr); const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); const r = { off, len: a.byteLength, type: a.constructor.name }; bufs.push(Array.from(b)); off += a.byteLength; return r; };
  W.lvl.updateMatrixWorld(true);
  W.lvl.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry, m = o.material;
    let tag = 'mesh';
    if (o === W.terrain) tag = 'terrain';
    else if (m.isShaderMaterial && m.side === T.BackSide) tag = 'sky';
    else if (m.isShaderMaterial) tag = 'shader';
    if (tag === 'sky') return;
    const it = { tag, name: o.name, inst: !!o.isInstancedMesh, count: o.isInstancedMesh ? o.count : 1,
      mat: { type: m.type, color: m.color ? '#' + m.color.getHexString() : null, map: m.map && m.map.image ? (m.map.image.currentSrc || m.map.image.src || '') : null, vc: !!m.vertexColors, flat: !!m.flatShading, transparent: !!m.transparent, opacity: m.opacity, alphaTest: m.alphaTest || 0, side: m.side },
      mw: Array.from(o.matrixWorld.elements),
      pos: put(g.attributes.position.array), nor: g.attributes.normal ? put(g.attributes.normal.array) : null,
      uv: g.attributes.uv ? put(g.attributes.uv.array) : null, col: g.attributes.color ? put(Float32Array.from(g.attributes.color.array)) : null, colN: g.attributes.color ? g.attributes.color.itemSize : 0,
      idx: g.index ? put(Uint32Array.from(g.index.array)) : null,
      im: o.isInstancedMesh ? put(o.instanceMatrix.array.slice(0, o.count * 16)) : null,
      ic: o.isInstancedMesh && o.instanceColor ? put(o.instanceColor.array.slice(0, o.count * 3)) : null };
    items.push(it);
  });
  const lk = W.look;
  return { items, bufs, look: lk, sun: [W.sunDir.x, W.sunDir.y, W.sunDir.z], level: W.level.id };
};

(async () => {
  const W0 = 405, H0 = 720; // 9:16 dikey (oyundaki dikey görüş açısı ile aynı)
  const o = await open({ viewport: { width: W0, height: H0 }, dpr: 1, hash: '#notrailer' });
  const p = o.page;
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
  await p.evaluate(() => { localStorage.setItem('hamle.v4', JSON.stringify({ wins: { malazgirt: 1, ayncalut: 1 }, tutDone: true, seenTrailer: true, seenTip: true, diff: 'normal', sound: false })); });
  await p.reload();
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
  await sleep(500);
  if (shot !== 'fragman') await p.evaluate((id) => Hamle.UI.useLevel(id), shot); // modeller kancadan önce yüklensin
  // model adları ve kayıt kancası
  await p.evaluate(() => {
    const V = Hamle.VAT; window.__rec = []; window.__names = Object.keys(V.models);
    window.__names.forEach((n, mi) => {
      const B = V.models[n], orig = B.push.bind(B);
      B.push = function (lod, e, clip, t0, rate, opa, hit, phase) {
        const now = V.uTime.value, el = (now - t0) * Math.abs(clip.loop ? clip.fps * rate : clip.fps * rate);
        const f = clip.loop ? (((el % clip.frames) + clip.frames) % clip.frames) : Math.min(Math.max(el, 0), clip.frames - 1);
        const row = clip.row + Math.floor(Math.max(f, 0));
        const yaw = Math.atan2(e[8], e[0]), sc = Math.hypot(e[0], e[1], e[2]);
        window.__rec.push(mi, row, e[12], e[13], e[14], yaw, sc, opa);
        return orig(lod, e, clip, t0, rate, opa, hit, phase, arguments[8], arguments[9], arguments[10]);
      };
    });
  });
  const names = await p.evaluate(() => window.__names);
  const dumpStatic = async (n) => {
    const d = await p.evaluate(DUMP);
    let total = 0; for (const b of d.bufs) total += b.length;
    const bin = Buffer.alloc(total); let o2 = 0; for (const b of d.bufs) { Buffer.from(b).copy(bin, o2); o2 += b.length; }
    delete d.bufs;
    fs.writeFileSync(path.join(out, `static_${n}.json`), JSON.stringify(d));
    fs.writeFileSync(path.join(out, `static_${n}.bin`), bin);
    console.log('sabit sahne', n, d.level, d.items.length, 'parça', (total / 1e6).toFixed(1), 'MB');
  };

  // çekimi başlat
  if (shot === 'fragman') await p.evaluate(() => { Hamle.UI.trailer(false); });
  else { await p.evaluate((id) => Hamle.UI.play(id), shot); await p.waitForFunction(() => Hamle.UI.state().mode === 'intro', null, { timeout: 60000 }); }
  await p.evaluate(() => Hamle.UI.freeze(true));
  const frames = [], recs = [];
  let lastLevel = null, staticN = 0;
  const maxF = shot === 'fragman' ? Math.round(18.2 * FPS) : Math.round(20 * FPS) - 1;
  for (let i = 0; i < maxF; i++) {
    const r = await p.evaluate((dt) => {
      window.__rec = [];
      Hamle.UI.stepFrame(dt);
      const W = Hamle.World, c = W.camera, s = Hamle.UI.state();
      return { mode: s.mode, level: W.level.id, cam: { p: [c.position.x, c.position.y, c.position.z], q: [c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w], fov: c.fov, near: c.near, far: c.far }, target: [W.cam.tx, W.heightAt(W.cam.tx, W.cam.tz) + 4, W.cam.tz], rec: window.__rec, shotI: Hamle.UI.st.trailShot, dust: Hamle.FX && Hamle.FX.dust && Hamle.FX.dust.dump ? Hamle.FX.dust.dump() : null };
    }, 1 / FPS);
    if (shot !== 'fragman' && r.mode !== 'intro') break;
    if (shot === 'fragman' && r.mode !== 'trailer') break;
    if (r.level !== lastLevel) { lastLevel = r.level; await dumpStatic(staticN); staticN++; }
    frames.push({ cam: r.cam, target: r.target, n: r.rec.length / 8, static: staticN - 1, shot: r.shotI });
    recs.push(Float32Array.from(r.rec));
    if (i % 48 === 0) console.log('kare', i, 'kopya', r.rec.length / 8, r.level);
  }
  let total = 0; for (const a of recs) total += a.byteLength;
  const bin = Buffer.alloc(total); let o3 = 0; for (const a of recs) { Buffer.from(a.buffer).copy(bin, o3); o3 += a.byteLength; }
  fs.writeFileSync(path.join(out, 'kareler.bin'), bin);
  fs.writeFileSync(path.join(out, 'kareler.json'), JSON.stringify({ fps: FPS, names, w: W0, h: H0, frames }));
  // her çekimin ilk karesinin oyun içi görüntüsü (renk eşleme için)
  console.log('kareler', frames.length, (total / 1e6).toFixed(1), 'MB');
  if (o.errors.length) console.log(o.errors.slice(0, 8).join('\n'));
  await o.close();
})().catch((e) => { console.error(e); process.exit(1); });
