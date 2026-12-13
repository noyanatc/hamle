// Bölüm dosyasında bir satırı değiştir: node test/setkey.js <dosya> <n.eşleşme> "<eski>" "<yeni>"
const fs = require('fs'), path = require('path');
const [file, nth, a, b] = process.argv.slice(2);
const p = path.join(__dirname, '..', 'js', 'levels', file + '.js');
let s = fs.readFileSync(p, 'utf8');
let idx = -1;
for (let i = 0; i <= +nth; i++) { idx = s.indexOf(a, idx + 1); if (idx < 0) { console.error('bulunamadı'); process.exit(1); } }
s = s.slice(0, idx) + b + s.slice(idx + a.length);
fs.writeFileSync(p, s);
console.log('ok');
