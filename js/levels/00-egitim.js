/* Eğitim Sahası — 60 saniyelik dokunmatik kontrol alıştırması (bölüm listesinde yer almaz) */
(function (H) {
  H.TUTORIAL = {
    id: 'egitim', order: 0, title: 'Eğitim Sahası', year: '', date: '', place: 'Talim alanı',
    you: 'Sen', foe: 'Talim birlikleri', youSide: 'Senin birliklerin', foeSide: 'Talim birlikleri',
    intro: 'Kontrolleri bir dakikada öğren.', forces: { you: '', foe: '', ratio: 0.5 },
    tutorial: true,
    terrain: [
      { kind: 'forest', x: 150, y: 860, rx: 150, ry: 140 },
      { kind: 'hill', x: 840, y: 800, rx: 140, ry: 120, h: 70 },
      { kind: 'label', x: 150, y: 700, text: 'Orman' },
      { kind: 'label', x: 840, y: 650, text: 'Tepe' }
    ],
    covers: [{ x: 840, y: 700, rx: 120, ry: 70, label: 'Tepe ardı' }],
    slots: [
      { id: 'sol', x: 330, y: 1150, label: 'Sol' },
      { id: 'merkez', x: 500, y: 1180, label: 'Merkez' },
      { id: 'sag', x: 670, y: 1150, label: 'Sağ' }
    ],
    player: [
      { id: 'suvari', type: 'lcav', name: 'Hafif süvari', short: 'Süvari', men: 3000, slot: 'sol' },
      { id: 'piyade', type: 'inf', name: 'Piyade', short: 'Piyade', men: 6000, slot: 'merkez', commander: true },
      { id: 'okcu', type: 'arch', name: 'Okçular', short: 'Okçular', men: 3000, slot: 'sag' }
    ],
    enemy: [
      { id: 'hedef1', type: 'inf', name: 'Talim kuklası (piyade)', short: 'Talim piyadesi', men: 4000, x: 420, y: 330, ai: 'hold', delay: 999, moraleMul: 0.8 },
      { id: 'hedef2', type: 'hcav', name: 'Talim kuklası (atlı)', short: 'Talim atlısı', men: 1500, x: 640, y: 300, ai: 'hold', delay: 999, commander: true }
    ],
    lowLoss: 50,
    tactic: () => false,
    hints: ['', '']
  };
})(globalThis.Hamle = globalThis.Hamle || {});
