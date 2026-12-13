/* Bölüm 2 — Cannae, MÖ 216 */
(function (H) {
  const terrain = [
    { kind: 'river', pts: [[40, 0], [70, 300], [45, 650], [80, 1000], [50, 1500]], w: 30 },
    { kind: 'label', x: 120, y: 200, text: 'Aufidus Nehri', small: true, rot: -1.45 },
    { kind: 'hill', x: 880, y: 1360, rx: 150, ry: 90, decor: true },
    { kind: 'label', x: 520, y: 760, text: 'Cannae Ovası' }
  ];
  const L = {
    id: 'cannae', order: 2, title: 'Cannae', year: 'MÖ 216', date: '2 Ağustos MÖ 216', place: 'Apulia, Güney İtalya',
    you: 'Hannibal Barka', foe: 'Konsüller Varro ve Paullus', youSide: 'Kartacalılar', foeSide: 'Romalılar',
    intro: 'Roma, neredeyse iki katın büyüklüğünde bir orduyla geldi ve piyadesini merkezde derin bir kütle hâlinde yığdı. Bu kütle seni ezip geçmek istiyor; onu durdurmak için önce içeri almayı düşündün mü?',
    forces: { you: '≈ 50.000', foe: '≈ 86.000', ratio: 0.37 },
    terrain,
    slots: [
      { id: 'sol_kanat', x: 190, y: 1060, label: 'Sol kanat (nehir yanı)' },
      { id: 'sol_ic', x: 310, y: 1040, label: 'Sol iç' },
      { id: 'merkez', x: 500, y: 1010, label: 'Merkez (öne bombeli)' },
      { id: 'sag_ic', x: 690, y: 1040, label: 'Sağ iç' },
      { id: 'sag_kanat', x: 820, y: 1060, label: 'Sağ kanat' },
      { id: 'arka', x: 500, y: 1290, label: 'Arka hat' }
    ],
    player: [
      { id: 'galya', type: 'inf', name: 'Galyalı ve İberyalı piyade', short: 'Galya-İberya', men: 22000, slot: 'sol_ic', moraleMul: 1.2 },
      { id: 'libya1', type: 'hinf', name: 'Libyalı ağır piyade (I)', short: 'Libyalılar', men: 5000, mul: 2.4, moraleMul: 1.3, slot: 'merkez' },
      { id: 'libya2', type: 'hinf', name: 'Libyalı ağır piyade (II)', short: 'Libyalılar', men: 5000, mul: 2.4, moraleMul: 1.3, slot: 'sag_ic' },
      { id: 'hasdrubal', type: 'hcav', name: 'Hasdrubal\'ın ağır süvarisi', short: 'Hasdrubal', men: 6500, mul: 1.9, moraleMul: 1.3, slot: 'sag_kanat' },
      { id: 'numidya', type: 'lcav', name: 'Numidya hafif süvarisi', short: 'Numidyalılar', men: 3500, mul: 1.6, moraleMul: 1.3, slot: 'sol_kanat' }
    ],
    enemy: [
      { id: 'rsuvari', type: 'hcav', name: 'Roma süvarisi (Paullus)', short: 'Roma süvarisi', men: 2400, x: 190, y: 440, ai: 'advance', delay: 2 },
      { id: 'lejyon_s', type: 'hinf', name: 'Lejyonlar (sol)', short: 'Lejyonlar', men: 24000, x: 410, y: 520, ai: 'push', delay: 2, noPursue: true, params: { lane: 1.2 }, mul: 1.0 },
      { id: 'lejyon_m', type: 'hinf', name: 'Lejyonlar (merkez)', short: 'Lejyonlar', men: 28000, x: 500, y: 430, ai: 'push', delay: 2, noPursue: true, params: { lane: 1.2 } },
      { id: 'lejyon_g', type: 'hinf', name: 'Lejyonlar (sağ)', short: 'Lejyonlar', men: 24000, x: 590, y: 520, ai: 'push', delay: 2, noPursue: true, params: { lane: 1.2 } },
      { id: 'msuvari', type: 'hcav', name: 'Müttefik süvarisi (Varro)', short: 'Müttefik süvari', men: 3600, x: 820, y: 440, ai: 'advance', delay: 2 }
    ],
    lowLoss: 20,
    foeBoost: { mul: 1.45, morale: 1.3 },
    script: {
      pos: { galya: { x: 500, y: 1010 }, libya1: { x: 310, y: 1040 }, libya2: { x: 690, y: 1040 }, hasdrubal: { x: 190, y: 1060 }, numidya: { x: 820, y: 1060 } },
      set: { galya: { form: 'crescent' } },
      orders: { galya: 'hold', hasdrubal: 'flank' },
      triggers: [
        { id: 'kiskac', when: (S, H) => { const g = H.U(S, 'galya'); return !!g && g.yielded > 70; }, uids: ['libya1', 'libya2'], o: 'charge', text: 'Romalılar içeri doldu: Libyalılar iki yandan kapatıyor.' }
      ]
    },
    tactic: (S) => !!S.marks.yield && (S.marks.encircle || 0) >= 2,
    tacticText: 'Merkez dağılmadan esnedi, Romalılar içeri doldu ve çember kapandı.',
    hints: [
      'Romalılar çok kalabalık ve merkeze yükleniyor. Merkezin dayanmak yerine başka bir şey yapabilir mi?',
      'Merkez dağılmadan geri esnerse Romalılar içeri dolar. İki yanında bekleyen ağır piyade ve kanattaki süvari o anda ne yapmalı?'
    ],
    history: {
      text: 'Cannae\'de Roma piyadesini merkezde alışılmadık derinlikte, sıkışık bir kütle hâlinde dizdi. Hannibal merkeze Galyalı ve İberyalı piyadeyi öne doğru bombeli bir yay biçiminde yerleştirdi; bu merkez baskı altında dağılmadan adım adım geri esnedi. Romalılar içeri doğru aktıkça iki yanda bekleyen Libyalı ağır piyade içe dönüp kütleyi yanlardan sıkıştırdı. Hasdrubal\'ın süvarisi önce nehir yanındaki Roma süvarisini dağıttı, sonra Roma ordusunun arkasına dolanıp çemberi kapattı. Antik kaynaklara göre Roma ordusunun büyük kısmı o gün öldürüldü ya da esir düştü.',
      simplified: 'Oyunda basitleştirildi: Hafif piyade ve atıcılar gösterilmedi. Hasdrubal\'ın önce Roma süvarisini dağıtıp sonra Numidyalılara yardıma gitmesi tek bir dolanma hareketiyle gösterildi.',
      lossHist: 14, lossText: 'Kartaca kaybı kaynaklara göre 5.700–8.000 kadar; ordusunun yaklaşık %12–16\'sı.'
    },
    reveal: [
      { pts: [[500, 1010], [500, 1230]], side: 0, label: 'Merkez esner' },
      { pts: [[500, 380], [500, 1080]], side: 1, label: 'Lejyonlar içeri akar' },
      { pts: [[300, 1110], [400, 1080]], side: 0, label: 'Libyalılar kapatır', gold: true },
      { pts: [[700, 1110], [600, 1080]], side: 0, label: '' , gold: true },
      { pts: [[190, 1060], [160, 520], [300, 260], [500, 330]], side: 0, label: 'Süvari arkadan çember', gold: true }
    ]
  };

  // TARİHİ YENİDEN YAZ — Varro olarak
  const M = (p) => H.mirrorPoint(p);
  L.reverse = {
    id: 'cannae_r', order: 2.5, reverseOf: 'cannae', title: 'Cannae — Tarihi Yeniden Yaz', year: 'MÖ 216', date: '2 Ağustos MÖ 216', place: 'Apulia',
    you: 'Gaius Terentius Varro', foe: 'Hannibal Barka', youSide: 'Romalılar', foeSide: 'Kartacalılar',
    intro: 'Bu kez Roma ordusu senin. Hannibal\'ın tuzağını biliyorsun: merkez esneyecek, yanlar kapanacak, süvari arkadan gelecek. Sayı üstünlüğünü bir felakete değil, zafere çevir.',
    forces: { you: '≈ 86.000', foe: '≈ 50.000', ratio: 0.63 },
    terrain: H.mirrorTerrain(terrain),
    slots: [
      { id: 'sol_kanat', x: 190, y: 1060, label: 'Sol kanat (nehir yanı)' },
      { id: 'sol', x: 380, y: 1070, label: 'Sol lejyonlar' },
      { id: 'merkez', x: 500, y: 1130, label: 'Merkez' },
      { id: 'sag', x: 620, y: 1070, label: 'Sağ lejyonlar' },
      { id: 'sag_kanat', x: 820, y: 1060, label: 'Sağ kanat' },
      { id: 'arka', x: 500, y: 1310, label: 'Arka (triarii)' }
    ],
    player: [
      { id: 'rsuvari', type: 'hcav', name: 'Roma süvarisi', short: 'Roma süvarisi', men: 2400, slot: 'sol_kanat' },
      { id: 'lejyon_s', type: 'hinf', name: 'Lejyonlar (sol)', short: 'Lejyonlar', men: 22000, slot: 'sol' },
      { id: 'lejyon_m', type: 'hinf', name: 'Lejyonlar (merkez)', short: 'Lejyonlar', men: 24000, slot: 'merkez' },
      { id: 'lejyon_g', type: 'hinf', name: 'Lejyonlar (sağ)', short: 'Lejyonlar', men: 22000, slot: 'sag' },
      { id: 'triarii', type: 'hinf', name: 'Triarii (kıdemli yedek)', short: 'Triarii', men: 8000, mul: 1.3, moraleMul: 1.3, slot: 'arka' },
      { id: 'msuvari', type: 'hcav', name: 'Müttefik süvarisi', short: 'Müttefik süvari', men: 3600, slot: 'sag_kanat' }
    ],
    enemy: [
      { id: 'galya', type: 'inf', name: 'Galyalı ve İberyalı piyade', short: 'Galya-İberya', men: 22000, x: 500, y: 490, ai: 'yield', moraleMul: 1.2 },
      { id: 'libya1', type: 'hinf', name: 'Libyalı ağır piyade', short: 'Libyalılar', men: 5000, mul: 2.4, moraleMul: 1.3, x: 300, y: 390, ai: 'pincer' },
      { id: 'libya2', type: 'hinf', name: 'Libyalı ağır piyade', short: 'Libyalılar', men: 5000, mul: 2.4, moraleMul: 1.3, x: 700, y: 390, ai: 'pincer' },
      { id: 'hasdrubal', type: 'hcav', name: 'Hasdrubal\'ın ağır süvarisi', short: 'Hasdrubal', men: 6500, mul: 1.9, moraleMul: 1.3, x: 190, y: 440, ai: 'flank' },
      { id: 'numidya', type: 'lcav', name: 'Numidya süvarisi', short: 'Numidyalılar', men: 3500, mul: 1.6, moraleMul: 1.3, x: 820, y: 440, ai: 'advance', delay: 2 },
      { id: 'hannibal', type: 'inf', name: 'Hannibal ve karargâh', short: 'Hannibal', men: 2000, x: 500, y: 330, ai: 'hold', commander: true }
    ],
    defaultBeh: 'advance',
    lowLoss: 25,
    timeWin: 0.5,
    foeBoost: { mul: 1.15, morale: 1.1 },
    script: {
      pos: {},
      set: { lejyon_s: { form: 'crescent' }, lejyon_g: { form: 'crescent' } },
      orders: { triarii: 'hold', msuvari: 'flank', lejyon_s: 'hold', lejyon_m: 'hold', lejyon_g: 'hold', rsuvari: 'hold' },
      triggers: [{ id: 'ileri', when: (S) => S.t > 15, uids: ['lejyon_s', 'lejyon_m', 'lejyon_g'], o: 'charge', text: 'Kartaca süvarisi yoruldu: lejyonlar sıkı düzende ileri.' }]
    },
    tactic: (S) => (S.marks.enc0 || 0) < 2,
    tacticLabel: 'Kıskacı boşa çıkar',
    hints: [
      'Merkezin içeri dalarsa yanların açık kalır. Yandan gelecek darbeye hazır olan kim?',
      'Kenardaki lejyonların yüzünü yanlara çevir; arkadan dolanacak süvariyi karşılayacak bir yedeğin olsun.'
    ],
    alt: 'Eğer Varro kazansaydı… Hannibal İtalya\'daki tek büyük ordusunu yitirir, Kartaca savaşın yükünü Afrika\'ya taşımak zorunda kalırdı. Roma belki bir kuşak önce Akdeniz\'in tek efendisi olur, "Cannae" adı da bugün askeri okullarda bir zaferin değil, bir tuzaktan kaçışın simgesi olarak anılırdı.'
  };
  H.addLevel(L);
})(globalThis.Hamle = globalThis.Hamle || {});
