/* Bölüm 3 — Malazgirt, 1071 */
(function (H) {
  const terrain = [
    { kind: 'hill', x: 90, y: 860, rx: 150, ry: 210, h: 75 },
    { kind: 'hill', x: 910, y: 860, rx: 150, ry: 210, h: 75 },
    { kind: 'hill', x: 500, y: 1420, rx: 260, ry: 70, decor: true },
    { kind: 'fort', x: 500, y: 70, label: 'Malazgirt Kalesi' },
    { kind: 'label', x: 500, y: 760, text: 'Malazgirt Ovası' },
    { kind: 'label', x: 110, y: 1095, text: 'Tepeler', small: true },
    { kind: 'label', x: 890, y: 1095, text: 'Tepeler', small: true }
  ];
  // oyuncu birlikleri: pusu yakından ya da kovalayan düşman tepelerin önüne gelince tetiklenir ve önce kovalayanı vurur
  const P0 = { r: 190, rp: 420, maxWait: 95, huntPursuer: true };
  // Bizans kanatları: merkezle aynı ağır yürüyüş; Romanos saldırıya geçince birkaç saniye sonra onlar da atılır
  const PW = { spd: 0.2, engage: 240, maxMarch: 85, with: 'romanos', withDelay: 4 };
  const L = {
    id: 'malazgirt', order: 3, title: 'Malazgirt', year: '1071', date: '26 Ağustos 1071', place: 'Malazgirt Ovası, Muş',
    you: 'Sultan Alp Arslan', foe: 'İmparator IV. Romanos Diogenes', youSide: 'Selçuklular', foeSide: 'Bizanslılar',
    youShort: 'Selçuklu', foeShort: 'Bizans', emblem: ['crescent', 'cross'],
    // zorluk ve ipucu: tek veri alanı (cevap asla yazıyla söylenmez; kolay seviyede ikinci cümle ve ilk yenilgide yaklaştıran ipucu)
    difficulty: {
      story: 'Alp Arslan, bu zırhlı orduyu göğüs göğüse yenemeyeceğini biliyordu.',
      easyLine: 'Peşine düşen düşman, düzenini kaybeder.',
      lossHint: 'Kanatlarını parlayan tepelerin ardına sürükle. Alp Arslan önce ok yağdırsın, Bizans yaklaşınca kaçar gibi yapsın.'
    },
    // açılış sineması: kamera Bizans zırhlarına iner, sonra iki yandaki tepelerin üzerinde oyalanır
    cine: {
      title: 'MALAZGİRT', sub: '26 Ağustos 1071', drums: 64,
      keys: [
        { t: 0, tx: -120, tz: -560, dist: 70, yaw: -0.4, pitch: 0.1, fov: 38 },
        { t: 5, tx: 60, tz: -575, dist: 95, yaw: 0.35, pitch: 0.14, fov: 38 },
        { t: 9, tx: -205, tz: 110, dist: 230, yaw: -0.6, pitch: 0.32, fov: 40 },
        { t: 13, tx: -195, tz: 120, dist: 200, yaw: -0.25, pitch: 0.3, fov: 40 },
        { t: 16.5, tx: 205, tz: 110, dist: 230, yaw: 0.5, pitch: 0.32, fov: 40 },
        { t: 20, tx: 0, tz: 140, dist: 640, yaw: 0, pitch: 0.75, fov: 42 }
      ]
    },
    ui: {
      foeCharge: ['Romanos hücuma kalktı!', 'Bizans ağır piyadesi ileri atılıyor.'],
      ambush: ['Hilal kapanıyor!', 'Tepelerdeki atlı okçular pusudan çıktı.'],
      foeCmdFall: ['Romanos\'un sancağı düştü!', 'İmparatorun ordusu çözülüyor.'],
      myCmdFall: ['Alp Arslan\'ın sancağı düştü!', 'Ordun dağılıyor.'],
      start: 'Bizans ordusu ağır ağır yaklaşıyor.', watch: 'Alp Arslan\'ın planını izle. İstersen araya gir.',
      win: { rout: 'Bizans ordusu dağıldı.', cmd: 'Romanos kaçtı; Bizans ordusu çözüldü.' },
      lose: { rout: 'Ordun dağıldı.', cmd: 'Alp Arslan düştü; ordu çözülüyor.', time: 'Akşam çöktü, Bizans hâlâ ayakta.' },
      noTactic: 'Kazandın, ama Alp Arslan\'ın dâhice hamlesini kullanmadın.'
    },
    intro: 'Bizans ordusu kalabalık, ağır zırhlı ve göğüs göğüse savaşa hazır. Senin atlı okçuların hızlı ama göğüs göğüse savaşta onlara denk değil; savaşı nerede ve nasıl yapacağını sen seçmelisin.',
    forces: { you: '≈ 20.000 – 30.000', foe: '≈ 40.000 – 60.000', ratio: 0.38 },
    terrain,
    slots: [
      { id: 'sol_tepe', x: 110, y: 900, label: 'Sol tepeler (gizli)', cover: true },
      { id: 'sol_kanat', x: 260, y: 1040, label: 'Sol kanat' },
      { id: 'merkez', x: 500, y: 1000, label: 'Merkez' },
      { id: 'sag_kanat', x: 740, y: 1040, label: 'Sağ kanat' },
      { id: 'sag_tepe', x: 890, y: 900, label: 'Sağ tepeler (gizli)', cover: true },
      { id: 'arka', x: 500, y: 1250, label: 'Arka' }
    ],
    // HAMLE 3 temposu: 1× hızda gerçek saniyede 0,42 sim saniyesi; savaş 3-5 dakika sürer.
    // Ritim: açılış (Bizans ağır yürüyüşü) → taciz (atlı okçular) → sahte kaçış → kovalama → hilal (pusu) → çöküş.
    timeScale: 0.24, tmax: 125, lethal: 0.45, lethalShot: 0.8, deployY: 820,
    player: [
      { id: 'alparslan', type: 'lcav', name: 'Alp Arslan ve merkez atlı okçular', short: 'Alp Arslan', men: 6000, mul: 1.4, moraleMul: 1.3, slot: 'merkez', commander: true, params: Object.assign({}, P0, { rallyY: 1280 }) },
      { id: 'sol', type: 'lcav', name: 'Sol kanat atlı okçuları', short: 'Sol kanat', men: 5000, mul: 1.4, moraleMul: 1.2, slot: 'sol_kanat', params: P0 },
      { id: 'sag', type: 'lcav', name: 'Sağ kanat atlı okçuları', short: 'Sağ kanat', men: 5000, mul: 1.4, moraleMul: 1.2, slot: 'sag_kanat', params: P0 },
      { id: 'gulam', type: 'hcav', name: 'Gulam ağır süvarisi', short: 'Gulamlar', men: 4000, mul: 1.6, moraleMul: 1.3, slot: 'arka', params: P0 }
    ],
    enemy: [
      { id: 'romanos', type: 'hinf', name: 'Romanos ve merkez kolu', short: 'Romanos', men: 16000, x: 500, y: 160, ai: 'march', commander: true, moraleMul: 1.1, params: { spd: 0.42, engage: 210, maxMarch: 85 } },
      { id: 'bsol', type: 'hcav', name: 'Bizans sol kanadı (Bryennios)', short: 'Sol kanat', men: 8000, x: 250, y: 195, ai: 'march', speedMul: 0.78, params: PW },
      { id: 'bsag', type: 'hcav', name: 'Bizans sağ kanadı (Aluattes)', short: 'Sağ kanat', men: 8000, x: 750, y: 195, ai: 'march', speedMul: 0.78, params: PW },
      { id: 'andronikos', type: 'hinf', name: 'Artçı: Andronikos Dukas', short: 'Artçı', men: 12000, x: 500, y: 40, ai: 'march', moraleMul: 1.1, params: { spd: 0.3, stopY: 330, engage: 160, maxMarch: 999, hurt: 0.8 } }
    ],
    events: [
      {
        id: 'andronikos', text: 'Andronikos Dukas artçıyla birlikte geri çekiliyor! Bizans saflarında "İmparator yenildi" söylentisi yayılıyor.',
        test: (S) => {
          const r = S.units.find((u) => u.id === 'romanos'), a = S.units.find((u) => u.id === 'andronikos');
          if (!r || !a || a.state !== 'ok' || a.loyal) return false;
          return S.t > 30 && (r.disorder > 0.35 || r.y > 820 || S.units.some((u) => u.side === 1 && u.state === 'rout'));
        },
        run: (S) => {
          for (const u of S.units) {
            if (u.id === 'andronikos') { u.beh = 'withdraw'; u.withdrawn = true; }
            else if (u.side === 1 && u.state === 'ok') u.morale -= 14;
          }
        }
      }
    ],
    lowLoss: 15,
    foeBoost: { mul: 1.3, morale: 1.2 },
    // Komutanın Hamlesi: önce taciz, Bizans yaklaşınca sahte kaçış, kovalayan Bizans tepelere girince hilal kapanır
    script: {
      pos: { alparslan: { x: 500, y: 960 }, gulam: { x: 330, y: 1180 }, sol: { x: 110, y: 900 }, sag: { x: 890, y: 900 } },
      orders: { alparslan: 'hold', sol: 'ambush', sag: 'ambush', gulam: 'hold' },
      triggers: [
        { id: 'harass', uids: ['alparslan'], o: 'skirmish', text: 'Atlı okçular Bizans saflarını ok yağmuruna tutuyor!',
          when: (S, H) => { const r = H.E(S, 'romanos'); return r && (r.y > 400 || S.t > 24); } },
        { id: 'feint', uids: ['alparslan'], o: 'feint', text: 'Alp Arslan\'ın merkezi kaçıyormuş gibi dönüyor…',
          when: (S) => S.trig && S.trig.harass != null && S.t > S.trig.harass + 13 },
        { id: 'skir2', uids: ['alparslan'], o: 'skirmish',
          when: (S) => S.log.some((e) => e.kind === 'rally' && e.u === 'alparslan') },
        { id: 'gulam', uids: ['gulam'], o: 'charge', text: 'Gulamlar hücuma kalktı!',
          when: (S) => (S.marks.ambush || 0) >= 1 && S.t > (S.trig && S.trig.feint ? S.trig.feint + 6 : 999) }
      ]
    },
    tactic: (S) => !!S.marks.feint && !!S.marks.lured && (S.marks.ambush || 0) >= 1,
    tacticText: 'Merkez kaçar gibi çekildi, Bizanslılar peşine düştü ve tepelerdeki pusu kapandı.',
    noyanPlan: { pos: { sol: { x: 260, y: 1040 }, sag: { x: 740, y: 1040 }, gulam: { x: 500, y: 1000 }, alparslan: { x: 500, y: 1250 } }, orders: { sol: 'ambush', sag: 'ambush', gulam: 'feint', alparslan: 'charge' } },
    hints: [
      'Bizans ağır birlikleri göğüs göğüse savaşta seni ezer. Onları hiç ezemeyecekleri bir yere çekebilir misin?',
      'Merkezin kaçıyormuş gibi yaparsa Bizanslılar peşine düşer. Peki iki yandaki tepelerde kim bekliyor olmalı?'
    ],
    history: {
      title: 'Malazgirt Zaferi',
      text: 'Malazgirt\'te Alp Arslan, ağır zırhlı Bizans ordusuyla göğüs göğüse çarpışmaktan kaçındı. Selçuklu merkezi gün boyu geri çekilerek Bizanslıları ovanın içlerine çekti, atlı okçular kanatlardan yıpratıcı ok yağmuru sürdürdü. Akşama doğru Romanos kampına dönmek için ordusunu çevirince düzen bozuldu; artçıyı komuta eden Andronikos Dukas imparatoru beklemeden çekildi. Selçuklular hilal biçiminde kapandı ve Bizans ordusu dağıldı. IV. Romanos Diogenes esir düştü; bir Bizans imparatorunun Müslüman bir hükümdara esir düşmesi bir ilkti.',
      simplified: 'Oyunda basitleştirildi: Bir günü aşkın süren çatışma birkaç dakikaya indirildi. Bizans ordusundaki Uz ve Peçenek paralı askerlerin saf değiştirmesi ve Ahlat yöresindeki ön çarpışmalar gösterilmedi.',
      lossHist: 8, lossText: 'Selçuklu kayıpları kaynaklarda net değil, ama Bizans\'a göre çok hafif olduğu kabul edilir; oyunda ölçü %8.'
    },
    reveal: [
      { pts: [[500, 1000], [500, 1280]], side: 0, label: 'Merkez kaçar gibi çekilir' },
      { pts: [[500, 380], [500, 1080]], side: 1, label: 'Bizans peşine düşer' },
      { pts: [[110, 900], [400, 1050]], side: 0, label: 'Hilal kapanır', gold: true },
      { pts: [[890, 900], [600, 1050]], side: 0, label: '', gold: true },
      { pts: [[500, 170], [500, 20]], side: 1, label: 'Artçı çekilir' }
    ]
  };

  // TARİHİ YENİDEN YAZ — Romanos olarak
  L.reverse = {
    id: 'malazgirt_r', order: 3.5, reverseOf: 'malazgirt', title: 'Malazgirt — Tarihi Yeniden Yaz', year: '1071', date: '26 Ağustos 1071', place: 'Malazgirt Ovası',
    you: 'IV. Romanos Diogenes', foe: 'Sultan Alp Arslan', youSide: 'Bizanslılar', foeSide: 'Selçuklular',
    intro: 'Bu kez Bizans ordusunu sen yönetiyorsun. Selçuklu merkezi kaçar gibi yapacak, tepelerde pusu var ve arkandaki Andronikos\'a güvenemezsin. Romanos\'un kaderini değiştir.',
    forces: { you: '≈ 40.000 – 60.000', foe: '≈ 20.000 – 30.000', ratio: 0.62 },
    defaultBeh: 'advance',
    terrain: H.mirrorTerrain(terrain),
    slots: [
      { id: 'sol', x: 250, y: 1070, label: 'Sol kanat' },
      { id: 'merkez', x: 500, y: 1100, label: 'Merkez' },
      { id: 'sag', x: 750, y: 1070, label: 'Sağ kanat' },
      { id: 'arka', x: 500, y: 1320, label: 'Artçı' }
    ],
    player: [
      { id: 'romanos', type: 'hinf', name: 'Romanos ve merkez kolu', short: 'Romanos', men: 16000, slot: 'merkez', moraleMul: 1.1 },
      { id: 'bsol', type: 'hcav', name: 'Sol kanat (Bryennios)', short: 'Sol kanat', men: 8000, slot: 'sol' },
      { id: 'bsag', type: 'hcav', name: 'Sağ kanat (Aluattes)', short: 'Sağ kanat', men: 8000, slot: 'sag' },
      { id: 'andronikos', type: 'hinf', name: 'Artçı: Andronikos Dukas', short: 'Artçı', men: 12000, slot: 'arka', moraleMul: 1.1 }
    ],
    enemy: [
      { id: 'alparslan', type: 'lcav', name: 'Alp Arslan ve merkez', short: 'Alp Arslan', men: 6000, mul: 1.4, moraleMul: 1.3, x: 500, y: 500, ai: 'feint', commander: true },
      { id: 'sol', type: 'lcav', name: 'Atlı okçular (tepe)', short: 'Atlı okçular', men: 5000, mul: 1.4, moraleMul: 1.2, x: 110, y: 600, ai: 'ambush', cover: true },
      { id: 'sag', type: 'lcav', name: 'Atlı okçular (tepe)', short: 'Atlı okçular', men: 5000, mul: 1.4, moraleMul: 1.2, x: 890, y: 600, ai: 'ambush', cover: true },
      { id: 'gulam', type: 'hcav', name: 'Gulam ağır süvarisi', short: 'Gulamlar', men: 4000, mul: 1.6, moraleMul: 1.3, x: 500, y: 250, ai: 'reserve' }
    ],
    events: [
      {
        id: 'andronikos', text: 'Andronikos Dukas artçıyla birlikte geri çekiliyor! Saflarında "İmparator yenildi" söylentisi yayılıyor.',
        test: (S) => { const a = S.units.find((u) => u.id === 'andronikos'); return S.t > 9 && a && a.state === 'ok' && !(a.order && ['charge', 'hold', 'attack', 'flank'].includes(a.order.type)); },
        run: (S) => { for (const u of S.units) { if (u.id === 'andronikos') { u.beh = 'withdraw'; u.withdrawn = true; } else if (u.side === 0 && u.state === 'ok') u.morale -= 14; } }
      }
    ],
    lowLoss: 25,
    foeBoost: { mul: 2.6, morale: 1.6 },
    script: {
      pos: {},
      set: { romanos: { pursue: false }, bsol: { pursue: false }, bsag: { pursue: false }, andronikos: { pursue: false } },
      orders: { romanos: 'hold', bsol: 'hold', bsag: 'hold', andronikos: 'hold' }
    },
    tactic: (S) => !S.evDone.andronikos,
    tacticLabel: 'Artçıyı bağla',
    hints: [
      'Kaçan düşmanın peşine düşen her birlik tuzağa yürür. Peki arkanı kime emanet ettin?',
      'Disiplinli birlikler kaçanı kovalamaz. Tepelerde ne olduğunu öğrenmek için öncü gönder; Andronikos\'u da savaşa bağla.'
    ],
    alt: 'Eğer Romanos kazansaydı… Selçuklu akınları Anadolu\'nun doğusunda bir süre daha sınır çatışması olarak kalabilirdi. Bizans, iç çekişmelere rağmen doğu sınırını toparlamak için zaman kazanır; Anadolu\'nun Türkleşmesi belki daha yavaş ve farklı bir yoldan ilerlerdi. Bu tamamen bir kurgudur.'
  };
  H.addLevel(L);
})(globalThis.Hamle = globalThis.Hamle || {});
