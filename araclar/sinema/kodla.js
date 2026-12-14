// İşlenmiş PNG karelerinden oyuna girecek videoyu yapar: 1080x1920, 24 fps, H.264, ≤6 MB, hızlı başlangıç; ilk kare kapak.
// node araclar/sinema/kodla.js <cekim> [hedef_MB=5.6]
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const c = process.argv[2], MB = +process.argv[3] || 5.6;
const kok = path.resolve(__dirname, '..', '..');
const src = path.join(__dirname, c, 'png');
const out = path.join(kok, 'assets', 'v');
fs.mkdirSync(out, { recursive: true });
const n = fs.readdirSync(src).filter((f) => f.endsWith('.png')).length;
const sure = n / 24;
const kbps = Math.floor((MB * 8 * 1024) / sure * 0.97);
const mp4 = path.join(out, c + '.mp4');
const tmp = path.join(__dirname, c, 'ffmpeg2pass');
// geçiş: son 1,5 saniyede renk tonu oyunun aynı andaki görüntüsüne yaklaşır (ortalama renk oranı, 6 adımda)
const ort = (f) => { const b = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-vf', 'crop=iw:ih*0.78:0:ih*0.11,scale=1:1:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']); return [b[0], b[1], b[2]]; };
let renk = '';
const oyun = path.join(__dirname, c, 'oyun_son.png');
if (fs.existsSync(oyun)) {
  const a = ort(path.join(src, String(n - 1).padStart(4, '0') + '.png')), b = ort(oyun);
  const g = a.map((v, i) => Math.min(1.6, Math.max(0.6, b[i] / Math.max(v, 1))));
  console.log('son kare', a, 'oyun', b, 'kazanç', g.map((v) => v.toFixed(2)));
  const R = 36, S = n - R;
  for (let k = 0; k < 6; k++) { const w = (k + 1) / 6; const gg = g.map((v) => (1 + (v - 1) * w).toFixed(3)); renk += `,colorchannelmixer=rr=${gg[0]}:gg=${gg[1]}:bb=${gg[2]}:enable='between(n,${S + k * 6},${S + k * 6 + 5})'`; }
}
const ortak = ['-framerate', '24', '-i', path.join(src, '%04d.png'), '-vf', 'scale=1080:1920:flags=lanczos' + renk + ',format=yuv420p',
  '-c:v', 'libx264', '-preset', 'slower', '-profile:v', 'high', '-level', '4.1', '-tune', 'film', '-b:v', kbps + 'k',
  '-maxrate', Math.round(kbps * 1.6) + 'k', '-bufsize', Math.round(kbps * 2) + 'k', '-g', '48', '-passlogfile', tmp, '-an'];
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...ortak, '-pass', '1', '-f', 'mp4', 'NUL']);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...ortak, '-pass', '2', '-movflags', '+faststart', mp4]);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(src, '0000.png'), '-vf', 'scale=540:960:flags=lanczos', '-q:v', '4', path.join(out, c + '.jpg')]);
for (const f of fs.readdirSync(path.join(__dirname, c))) if (f.startsWith('ffmpeg2pass')) fs.unlinkSync(path.join(__dirname, c, f));
const mb = fs.statSync(mp4).size / 1048576;
console.log(c, n, 'kare', sure.toFixed(1), 's', kbps, 'kbps', mb.toFixed(2), 'MB', mb <= 6 ? 'TAMAM' : 'BÜYÜK');
