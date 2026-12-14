// HAMLE — Telegram bildirimi (yalnızca sendMessage; gelen mesajları ASLA okumaz)
// Kullanım: node bildir.js "mesaj"   ya da   require('./bildir')('mesaj')
const fs = require('fs'), path = require('path'), https = require('https');
function env() {
  const o = {};
  try {
    for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
      const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (m) o[m[1]] = m[2];
    }
  } catch (e) { /* .env yok */ }
  return o;
}
function bildir(text) {
  const e = env();
  if (!e.TELEGRAM_TOKEN || !e.TELEGRAM_CHAT_ID) return Promise.reject(new Error('.env içinde token ya da chat id yok'));
  const msg = text.startsWith('⬜ HAMLE') ? text : '⬜ HAMLE — ' + text;
  const body = JSON.stringify({ chat_id: e.TELEGRAM_CHAT_ID, text: msg, disable_web_page_preview: false });
  return new Promise((res, rej) => {
    const req = https.request({ host: 'api.telegram.org', path: '/bot' + e.TELEGRAM_TOKEN + '/sendMessage', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }, timeout: 20000 }, (r) => {
      let d = ''; r.on('data', (c) => (d += c));
      r.on('end', () => { try { const j = JSON.parse(d); j.ok ? res(true) : rej(new Error(j.description || 'gönderilemedi')); } catch (x) { rej(new Error('yanıt okunamadı')); } });
    });
    req.on('error', rej); req.on('timeout', () => req.destroy(new Error('zaman aşımı')));
    req.end(body);
  });
}
// Hazır kalıplar (her mesaj ⬜ HAMLE ile başlar; başka projelerin bildirimleriyle karışmasın)
const SITE = 'https://noyanatc.github.io/hamle/';
const link = (v) => SITE + (v ? '?v=' + v : '');
bildir.kalip = {
  renderSuruyor: () => '⬜ HAMLE — Kod bitti. HAMLE render\'ı devam ediyor, bitince ayrıca bildirim gelecek.',
  renderBitti: (v) => '⬜ HAMLE render\'ı bitti ✅ Oyunu aç: ' + link(v),
  yayinBitti: (v) => '⬜ HAMLE — Yayın bitti, yeni sürüm hazır ✅ Oyunu aç: ' + link(v),
  renderYok: () => '⬜ HAMLE — Kod bitti. Render\'lık bir şey yok.',
  hata: (sebep) => '⬜ HAMLE — HATA: ' + sebep,
  link
};
module.exports = bildir;
if (require.main === module) {
  bildir(process.argv.slice(2).join(' ') || '⬜ HAMLE — deneme').then(() => console.log('gönderildi'), (e) => { console.error('HATA: ' + e.message); process.exitCode = 1; });
}
