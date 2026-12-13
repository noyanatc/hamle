// Uygulama simgelerini görünmez tarayıcıda çizip PNG olarak kaydeder
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const out = path.join(__dirname, '..', 'icons');
fs.mkdirSync(out, { recursive: true });
const html = `<html><body style="margin:0;background:#000"><canvas id="c"></canvas><script>
function draw(S, mask){
  const c=document.getElementById('c'); c.width=S; c.height=S; const g=c.getContext('2d');
  const gr=g.createRadialGradient(S*.5,S*.3,S*.05,S*.5,S*.5,S*.75); gr.addColorStop(0,'#22305a'); gr.addColorStop(1,'#0b1222');
  g.fillStyle=gr; g.fillRect(0,0,S,S);
  const p = mask ? S*.16 : S*.07;
  g.strokeStyle='#c4a15a'; g.lineWidth=S*.012; g.strokeRect(p,p,S-2*p,S-2*p);
  g.lineWidth=S*.005; g.strokeRect(p+S*.025,p+S*.025,S-2*p-S*.05,S-2*p-S*.05);
  const fg=g.createLinearGradient(0,S*.25,0,S*.75); fg.addColorStop(0,'#f3e2ad'); fg.addColorStop(.6,'#c4a15a'); fg.addColorStop(1,'#8f7238');
  g.fillStyle=fg; g.font='500 '+(mask?S*.40:S*.52)+'px "Palatino Linotype",Palatino,Georgia,serif'; g.textAlign='center'; g.textBaseline='middle';
  g.fillText('H', S/2, S*.53);
  // küçük yıldız
  g.save(); g.translate(S/2, mask? S*.27: S*.19); g.beginPath();
  const r=S*.04; for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5, rr=i%2?r*.45:r; g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);} g.closePath(); g.fill(); g.restore();
  return c.toDataURL('image/png');
}
</script></body></html>`;
(async () => {
  const b = await chromium.launch({ headless: true });
  const p = await b.newPage();
  await p.setContent(html);
  for (const [name, S, mask] of [['icon-192.png', 192, false], ['icon-512.png', 512, false], ['icon-maskable-512.png', 512, true], ['apple-touch-icon.png', 180, false]]) {
    const d = await p.evaluate(([S, m]) => draw(S, m), [S, mask]);
    fs.writeFileSync(path.join(out, name), Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close();
  console.log('simgeler hazır');
})();
