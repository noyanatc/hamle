/* Bölüm 7 — Mohaç, 1526 */
(function (H) {
  const terrain = [
    { kind: 'river', pts: [[960, 0], [930, 400], [975, 800], [940, 1200], [970, 1500]], w: 40 },
    { kind: 'marsh', x: 860, y: 520, rx: 110, ry: 330 },
    { kind: 'river', pts: [[860, 300], [700, 250], [520, 200], [300, 150], [0, 120]], w: 10, decor: true, creek: true },
    { kind: 'hill', x: 500, y: 1400, rx: 420, ry: 90 },
    { kind: 'label', x: 965, y: 640, text: 'Tuna', small: true, rot: 1.5 },
    { kind: 'label', x: 380, y: 130, text: 'Csele deresi', small: true },
    { kind: 'label', x: 500, y: 760, text: 'Mohaç Ovası' }
  ];
  const L = {
    id: 'mohac', order: 7, title: 'Mohaç', year: '1526', date: '29 Ağustos 1526', place: 'Mohaç Ovası, Güney Macaristan',
    you: 'Kanuni Sultan Süleyman', foe: 'Macar Kralı II. Lajos', youSide: 'Osmanlılar', foeSide: 'Macarlar',
    intro: 'Macar ağır zırhlı şövalyeleri tek bir hücumla saflarını yarmayı umuyor. Bu hücumu göğüslemek yerine nereye yönlendireceğini sen seçebilirsin.',
    forces: { you: '≈ 50.000 – 60.000', foe: '≈ 25.000 – 30.000', ratio: 0.66 },
    terrain,
    slots: [
      { id: 'on_sol', x: 300, y: 980, label: 'Ön hat sol' },
      { id: 'on_merkez', x: 500, y: 960, label: 'Ön hat merkez' },
      { id: 'on_sag', x: 700, y: 980, label: 'Ön hat sağ' },
      { id: 'padisah', x: 500, y: 1200, label: 'Padişahın önü (merkez)' },
      { id: 'sol_kanat', x: 120, y: 1100, label: 'Sol kanat' },
      { id: 'sag_kanat', x: 760, y: 1150, label: 'Sağ kanat' }
    ],
    player: [
      { id: 'rumeli', type: 'hcav', name: 'Rumeli sipahileri (İbrahim Paşa)', short: 'Rumeli', men: 12000, slot: 'padisah', params: { rallyX: 230 } },
      { id: 'anadolu', type: 'hcav', name: 'Anadolu sipahileri', short: 'Anadolu', men: 10000, slot: 'on_sol' },
      { id: 'yeniceri', type: 'jan', name: 'Yeniçeriler', short: 'Yeniçeriler', men: 8000, mul: 1.4, moraleMul: 1.2, slot: 'on_merkez', commander: true },
      { id: 'topcu', type: 'art', name: 'Topçular', short: 'Toplar', men: 3000, mul: 1.6, slot: 'on_sag' },
      { id: 'akinci', type: 'lcav', name: 'Akıncılar', short: 'Akıncılar', men: 8000, slot: 'sol_kanat' }
    ],
    enemy: [
      { id: 'tomori', type: 'hcav', name: 'Tomori\'nin ağır süvarisi', short: 'Tomori', men: 6000, mul: 1.7, moraleMul: 1.2, x: 420, y: 470, ai: 'charge', delay: 2 },
      { id: 'hsag', type: 'hcav', name: 'Macar sağ kanat süvarisi', short: 'Süvari', men: 4000, mul: 1.7, x: 640, y: 470, ai: 'charge', delay: 3 },
      { id: 'hpiyade', type: 'inf', name: 'Macar ve paralı piyade', short: 'Piyade', men: 10000, x: 500, y: 560, ai: 'push', delay: 6 },
      { id: 'lajos', type: 'hcav', name: 'II. Lajos ve muhafızlar', short: 'Lajos', men: 2500, mul: 1.5, x: 500, y: 330, ai: 'advance', delay: 14, commander: true },
      { id: 'htop', type: 'art', name: 'Macar topları', short: 'Toplar', men: 800, x: 300, y: 560, ai: 'hold' }
    ],
    events: [
      { id: 'csele', text: 'II. Lajos savaş alanından kaçarken taşkın Csele deresinde boğuldu.', test: (S) => S.units.some((u) => u.id === 'lajos' && u.state === 'rout'), run: () => {} }
    ],
    cards: ['feint', 'wagonfort', 'flank', 'charge', 'holdline'],
    lowLoss: 12,
    foeBoost: { mul: 1.4, morale: 1.2 },
    best: { place: { rumeli: 'on_merkez', yeniceri: 'on_sag', topcu: 'padisah', anadolu: 'sag_kanat', akinci: 'sol_kanat' }, cards: { rumeli: 'feint', topcu: 'wagonfort', akinci: 'flank' } },
    solution: function (plan, L) {
      const cards = L.player.map((u) => H.cardOf(plan, u.id));
      return cards.includes('feint') && cards.includes('wagonfort') && cards.includes('flank');
    },
    hints: [
      'Macar şövalyelerinin ilk hücumu çok sert. Onu karşılamak zorunda mısın, yoksa başka bir yere mi yönlendirmelisin?',
      'Ön hattaki birlik çekilirse şövalyeler peşinden gelir. Tam o yolun sonunda neyin beklemesini isterdin? Kanatlar da boş durmasın.'
    ],
    history: {
      text: 'Mohaç\'ta Macar ağır süvarisi Osmanlı ön safındaki Rumeli birliklerine yüklendi; Rumeli kuvvetleri hücumun önünden açıldı ve şövalyeler Osmanlı merkezine doğru ilerledi. Merkezde, padişahın önünde zincirlerle birbirine bağlı toplar ve arkalarındaki yeniçeriler bekliyordu; yoğun top ve tüfek ateşi hücumu durdurdu. Ardından Osmanlı süvarisi kanatlardan dolanarak Macar ordusunu sardı. Savaş iki saatten kısa sürede bitti; II. Lajos kaçarken taşkın Csele deresinde boğuldu.',
      simplified: 'Oyunda basitleştirildi: Rumeli kuvvetlerinin çekilmesinin planlı bir tuzak mı, yoksa hücumun önünde geri itilme mi olduğu tarihçiler arasında tartışmalıdır. Birlik sayıları yuvarlandı.',
      lossHist: 5, lossText: 'Osmanlı kayıpları kaynaklara göre birkaç bin civarında; ordunun yaklaşık %3–5\'i.'
    },
    reveal: [
      { pts: [[500, 960], [240, 1240]], side: 0, label: 'Ön saf açılır' },
      { pts: [[420, 470], [500, 1120]], side: 1, label: 'Şövalyeler merkeze dalar' },
      { pts: [[500, 1200], [500, 1130]], side: 0, label: 'Zincirli toplar ateşler', gold: true },
      { pts: [[120, 1100], [60, 500], [400, 330]], side: 0, label: 'Kanattan dolanma', gold: true }
    ]
  };
  L.reverse = {
    id: 'mohac_r', order: 7.5, reverseOf: 'mohac', title: 'Mohaç — Tarihi Yeniden Yaz', year: '1526', date: '29 Ağustos 1526', place: 'Mohaç Ovası',
    you: 'II. Lajos', foe: 'Kanuni Sultan Süleyman', youSide: 'Macarlar', foeSide: 'Osmanlılar',
    intro: 'Bu kez Macar ordusu senin. Önündeki Osmanlı safı çekilip seni zincirli topların önüne çekecek. Şövalyelerinin hücum gücünü doğru hedefe yönelt.',
    forces: { you: '≈ 25.000 – 30.000', foe: '≈ 50.000 – 60.000', ratio: 0.34 },
    defaultBeh: 'advance',
    terrain: H.mirrorTerrain(terrain),
    slots: [
      { id: 'sol', x: 300, y: 1030, label: 'Sol' },
      { id: 'merkez', x: 500, y: 1000, label: 'Merkez' },
      { id: 'sag', x: 700, y: 1030, label: 'Sağ' },
      { id: 'arka', x: 500, y: 1200, label: 'Arka' },
      { id: 'sol_kanat', x: 120, y: 1120, label: 'Sol kanat' }
    ],
    player: [
      { id: 'tomori', type: 'hcav', name: 'Tomori\'nin ağır süvarisi', short: 'Tomori', men: 6000, mul: 1.7, moraleMul: 1.2, slot: 'merkez' },
      { id: 'hsag', type: 'hcav', name: 'Sağ kanat süvarisi', short: 'Süvari', men: 4000, mul: 1.7, slot: 'sag' },
      { id: 'hpiyade', type: 'inf', name: 'Macar ve paralı piyade', short: 'Piyade', men: 10000, slot: 'sol' },
      { id: 'lajos', type: 'hcav', name: 'II. Lajos ve muhafızlar', short: 'Lajos', men: 2500, mul: 1.5, slot: 'arka' },
      { id: 'htop', type: 'art', name: 'Macar topları', short: 'Toplar', men: 800, slot: 'sol_kanat' }
    ],
    enemy: [
      { id: 'rumeli', type: 'hcav', name: 'Rumeli sipahileri', short: 'Rumeli', men: 12000, x: 500, y: 540, ai: 'feint', params: { rallyX: 240 } },
      { id: 'topcu', type: 'art', name: 'Zincirli toplar', short: 'Toplar', men: 3000, mul: 1.6, x: 500, y: 300, ai: 'wagonfort' },
      { id: 'yeniceri', type: 'jan', name: 'Yeniçeriler', short: 'Yeniçeriler', men: 8000, mul: 1.4, moraleMul: 1.2, x: 640, y: 330, ai: 'hold', commander: true },
      { id: 'akinci', type: 'lcav', name: 'Akıncılar', short: 'Akıncılar', men: 8000, x: 120, y: 400, ai: 'flank' },
      { id: 'anadolu', type: 'hcav', name: 'Anadolu sipahileri', short: 'Anadolu', men: 10000, x: 760, y: 350, ai: 'reserve' }
    ],
    cards: ['discipline', 'discipline', 'guardflank', 'flank', 'charge'],
    lowLoss: 30,
    foeBoost: { mul: 1.0, morale: 1.0 },
    best: { place: { tomori: 'sol_kanat', hsag: 'arka', hpiyade: 'sag', lajos: 'merkez', htop: 'sol' }, cards: { lajos: 'discipline', hsag: 'discipline', hpiyade: 'guardflank' } },
    solution: function (plan, L) { const m = H.unitAt(plan, L, 'merkez'); return !!m && H.cardOf(plan, m.id) === 'discipline'; },
    solutionLabel: 'Tuzağa düşme',
    hints: [
      'Kaçan Rumeli süvarisinin peşine düşen şövalyeler doğrudan topların önüne gider. Hücumu başka bir yöne çevirebilir misin?',
      'Şövalyelerini disiplinli tut; hızlı süvarini yan taraftan topların arkasına dolandır.'
    ],
    alt: 'Eğer Lajos kazansaydı… Osmanlı\'nın Orta Avrupa\'ya ilerleyişi birkaç on yıl gecikebilir, Macar krallığı bölünmeden ayakta kalabilirdi. Habsburgların Macar tahtını devralması da belki hiç gerçekleşmezdi. Bu tamamen bir kurgudur.'
  };
  H.addLevel(L);
})(globalThis.Hamle = globalThis.Hamle || {});
