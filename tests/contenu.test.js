'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, isVisible, openTab } = require('./helpers');

test('la routine affiche ses quatre cartes et leurs liens internes', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const cartes = [...doc.querySelectorAll('#routine .routine-card')];
  assert.equal(cartes.length, 4);
  cartes.forEach(c => assert.equal(isVisible(c), true));
  /* l'ordre des cartes est celui du devoir du 1er décembre 2026 : l'alternance
     index–majeur, les pistes 4 et 5, le dorien, la technique */
  const liens = [...doc.querySelectorAll('#routine .routine-link')].map(a => a.getAttribute('href'));
  assert.deepEqual(liens, ['#alternance', 'https://youtu.be/Rjsv2TpwNSQ',
    '#passage-4', '#passage-5', '#/theorie',
    '#pentatonique', '#/theorie']);
  assert.match(doc.querySelector('#routine .hint').textContent, /1er décembre 2026/);
  /* un exercice par jour, de #5 à #11, toujours avec la batterie */
  assert.match(cartes[0].textContent, /#5 à #11/);
  assert.match(cartes[0].textContent, /Un exercice par jour/);
  assert.match(cartes[0].textContent, /avec la batterie/);
  assert.equal(cartes[2].querySelector('.routine-link').dataset.anchor, 'modes');
  /* les formes de pentatonique continuent, pour la technique */
  assert.match(cartes[3].querySelector('.routine-time').textContent, /technique/);
  liens.filter(h => h.startsWith('#') && !h.startsWith('#/'))
    .forEach(h => assert.ok(doc.getElementById(h.slice(1)), h + ' ne mène nulle part'));
  /* la transposition vit dans la fiche théorie : la carte y emmène, section ouverte */
  const versTheorie = cartes[3].querySelector('.routine-link[data-goto]');
  assert.equal(versTheorie.dataset.goto, 'theorie');
  assert.equal(versTheorie.dataset.anchor, 'transposer');
  versTheorie.click();
  assert.equal(isVisible(doc.getElementById('transposer')), true, "le lien n'ouvre pas la section Transposer");
  assert.equal(isVisible(doc.getElementById('routine')), false);
});

test("la section improvisation porte la piste du cours, en fenêtre à part", () => {
  const { doc, win } = load();
  openTab(doc, 'basse');
  const sec = doc.getElementById('impro');
  assert.equal(isVisible(sec), true);
  const lien = doc.querySelector('#impro .track-card .play-link');
  assert.ok(lien, 'lien de la piste absent');
  assert.equal(isVisible(lien), true);
  assert.equal(lien.getAttribute('href'),
    'https://www.youtube.com/watch?v=gvOmQCdW6qs&list=PLFezkIXPVPrM&index=4');
  assert.equal(lien.target, '_blank');
  assert.equal(lien.rel, 'noopener');
  /* comme les pistes de batterie, elle s'ouvre dans la fenêtre dédiée */
  const appels = [];
  win.open = (url, nom) => { appels.push({ url, nom }); return { focus(){} }; };
  lien.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.deepEqual(appels, [{ url: lien.href, nom: 'piste-batterie' }]);
  /* les règles du cours sont mises en avant, celle du 17 septembre comprise */
  const regle = doc.querySelector('#impro .rule').textContent;
  assert.match(regle, /fondamentale au changement d'accord/);
  assert.match(regle, /fondamentale sur le premier temps de chaque mesure/);
  /* le retour du cours du 17 septembre : temps forts, power chord, tierce en touche */
  const retour = doc.getElementById('impro-retour');
  assert.ok(retour, 'retour du 17 septembre absent');
  assert.equal(isVisible(retour), true);
  for (const bout of ['17 septembre 2026', 'Temps forts, temps faibles', 'power chord',
                      'La tierce en touche', 'D♯', 'Une forme à la fois']){
    assert.ok(retour.textContent.includes(bout), 'manque : ' + bout);
  }
});

test("les deux formes d'arpège ne diffèrent que par la tierce", () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const blocs = [...doc.querySelectorAll('#forme-list .tab-block')];
  assert.deepEqual(blocs.map(b => b.id), ['fo-min', 'fo-maj']);
  blocs.forEach(b => assert.equal(isVisible(b), true, b.id + ' rendu mais pas visible'));

  const forme = id => [...doc.querySelectorAll('#' + id + ' .forme-note')].map(g => ({
    corde: g.dataset.corde, fret: +g.dataset.case, note: g.dataset.note, degre: g.dataset.degre,
  }));
  const min = forme('fo-min'), maj = forme('fo-maj');
  assert.deepEqual(min, [
    { corde:'E', fret:5, note:'A', degre:'1' },
    { corde:'A', fret:7, note:'E', degre:'5' },
    { corde:'D', fret:7, note:'A', degre:'8' },
    { corde:'G', fret:5, note:'C', degre:'♭3' },
  ]);
  assert.deepEqual(maj, [
    { corde:'E', fret:3, note:'G', degre:'1' },
    { corde:'A', fret:5, note:'D', degre:'5' },
    { corde:'D', fret:5, note:'G', degre:'8' },
    { corde:'G', fret:4, note:'B', degre:'3' },
  ]);
  /* la même boîte, mobile : seuls les écarts à la fondamentale comptent,
     et le seul qui change entre mineur et majeur est celui de la tierce */
  const ecarts = f => f.map(n => n.fret - f[0].fret);
  assert.deepEqual(ecarts(min), [0, 2, 2, 0]);
  assert.deepEqual(ecarts(maj), [0, 2, 2, 1]);
  assert.deepEqual(min.map(n => n.corde), maj.map(n => n.corde));
  /* la forme vient de l'exercice #2, elle est annoncée comme mobile */
  assert.match(doc.getElementById('fo-min').textContent, /case 7 → Bm/);
});

test('les 4 exercices avancés sont rendus et visibles', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const blocs = [...doc.querySelectorAll('#pluck-list .tab-block')];
  assert.equal(blocs.length, 4);
  assert.deepEqual(blocs.map(b => b.id), ['px-p1','px-p2','px-p3','px-p4']);
  blocs.forEach(b => assert.equal(isVisible(b), true, b.id + ' rendu mais pas visible'));
  /* depuis le 24 septembre 2026, la priorité de la semaine n'est plus ici :
     aucun exercice ne porte le badge, mais le #4 garde la consigne du 17 */
  assert.equal(doc.querySelector('#pluck-list .tab-block.prio'), null);
  assert.match(doc.getElementById('px-p4').textContent, /17 septembre 2026/);
  assert.match(doc.querySelector('#pluck-avance .hint').textContent, /24 septembre/);
  /* seul le #3 reste optionnel */
  const optionnels = [...doc.querySelectorAll('#pluck-list .tab-block')]
    .filter(b => /si tu as le temps/.test(b.querySelector('.tab-head').textContent))
    .map(b => b.id);
  assert.deepEqual(optionnels, ['px-p3']);
  assert.equal(doc.querySelectorAll('#pluck-list .prio-badge').length, 0);
  /* la règle commune est bien mise en avant */
  assert.match(doc.querySelector('#pluck-avance .rule').textContent,
    /Ne jamais répéter le même doigt/);
});

test('les quatre exercices portent leurs tablatures', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const svg = id => [...doc.querySelectorAll('#' + id + ' .tab-scroll svg')];
  assert.equal(svg('px-p1').length, 1, 'exercice #1 : une mesure');
  assert.equal(svg('px-p2').length, 2, 'exercice #2 : quatre accords sur deux lignes');
  assert.equal(svg('px-p3').length, 1, 'exercice #3 : la cellule de deux mesures');
  assert.equal(svg('px-p4').length, 1, 'exercice #4 : les deux mesures');
  /* plus aucun emplacement en attente de transcription */
  assert.equal(doc.querySelectorAll('#pluck-list .todo-slot').length, 0);
  assert.ok(!doc.getElementById('pluck-list').textContent.includes('02_PluckingHand'));
});

test('les exercices 3 et 4 sont en 4/4, huit croches par mesure', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  for (const id of ['px-p3', 'px-p4']){
    const svg = doc.querySelector('#' + id + ' .tab-scroll svg');
    const et = [...svg.querySelectorAll('text')].filter(t => t.textContent === 'et');
    assert.equal(et.length, 8, id + ' : 2 mesures × 4 contretemps');
    const temps = [...svg.querySelectorAll('text')]
      .filter(t => +t.getAttribute('font-size') === 10 && /^[1-9]$/.test(t.textContent))
      .map(t => t.textContent);
    assert.deepEqual(temps, ['1','2','3','4','1','2','3','4']);
  }
});

test('exercices 3 et 4 : les croches se lisent par groupes de quatre', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  for (const id of ['px-p3', 'px-p4']){
    const svg = doc.querySelector('#' + id + ' .tab-scroll svg');
    /* les traits de liaison sont courts et horizontaux : ni les lignes de
       cordes, qui traversent toute la tablature, ni les barres de mesure,
       qui sont verticales */
    const liens = [...svg.querySelectorAll('line')].filter(l => {
      const dx = +l.getAttribute('x2') - +l.getAttribute('x1');
      return l.getAttribute('y1') === l.getAttribute('y2') && dx > 0 && dx < 20;
    });
    assert.equal(liens.length, 12,
      id + ' : 2 mesures × 2 groupes de 4 croches × 3 liaisons');
  }
});

test("exercice #4 : chaque mesure porte son « ×2 »", () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const svg = doc.querySelector('#px-p4 .tab-scroll svg');
  const marques = [...svg.querySelectorAll('text')].filter(t => t.textContent === '×2');
  assert.equal(marques.length, 2,
    'la première mesure se joue deux fois, puis la seconde deux fois');
  /* les autres exercices n'en portent pas : leur reprise est d'une autre forme */
  for (const id of ['px-p1', 'px-p2', 'px-p3']){
    const autres = [...doc.querySelectorAll('#' + id + ' .tab-scroll svg text')]
      .filter(t => /^×\d$/.test(t.textContent));
    assert.equal(autres.length, 0, id);
  }
});

test('les tablatures basse ont 4 lignes de cordes, G D A E de haut en bas', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  for (const s of doc.querySelectorAll('#pluck-list .tab-scroll svg')){
    const noms = [...s.querySelectorAll('text')]
      .filter(t => +t.getAttribute('x') === 14)
      .map(t => t.textContent);
    assert.deepEqual(noms, ['G','D','A','E']);
  }
});

test('exercice #1 : 12 croches, chaque note jouée deux fois, doigts 1 et 3', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const svg = doc.querySelector('#px-p1 .tab-scroll svg');
  /* les cases sont écrites en gras dans les pastilles ; 6 notes × 2 = 12 */
  const cases = [...svg.querySelectorAll('text')]
    .filter(t => t.getAttribute('text-anchor') === 'middle' && /^\d+$/.test(t.textContent));
  const suite = cases.map(t => t.textContent);
  /* 12 cases + la ligne de comptage 1..6 + les doigtés */
  assert.ok(suite.length >= 12);
  /* la mesure est à 6 temps : le comptage va de 1 à 6 */
  const comptage = [...svg.querySelectorAll('text')].filter(t => t.textContent === 'et');
  assert.equal(comptage.length, 6, '6 contretemps pour une mesure à 6/4');
  /* seuls les doigts 1 et 3 sont utilisés */
  const doigts = [...svg.querySelectorAll('text')]
    .filter(t => +t.getAttribute('font-size') === 10.5)
    .map(t => t.textContent);
  assert.equal(doigts.length, 12);
  assert.deepEqual([...new Set(doigts)].sort(), ['1','3']);
});

test('exercice #2 : les quatre accords Am G F E, chacun sur une mesure', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const accords = [...doc.querySelectorAll('#px-p2 .tab-scroll svg text')]
    .filter(t => +t.getAttribute('font-size') === 12.5 && /^[A-G](m)?$/.test(t.textContent)
                 && +t.getAttribute('y') < 30)
    .map(t => t.textContent);
  assert.deepEqual(accords, ['Am','G','F','E']);
  /* G et F ont la même forme, deux cases d'écart */
  const notes = doc.querySelector('#px-p2').textContent;
  assert.match(notes, /G et F ont la même forme/);
  assert.match(notes, /fondamentale · quinte · octave · tierce · octave · quinte/);
});

test('le manche de la basse a 4 cordes G D A E et 12 cases', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const fb = doc.getElementById('fretboard-basse');
  assert.equal(isVisible(fb), true, 'le manche est dans le DOM mais pas visible');
  const pastilles = fb.querySelectorAll('.note-g');
  assert.equal(pastilles.length, 4 * 13, '4 cordes × (case 0 à 12)');
  /* cordes à vide, de haut en bas */
  const vides = [...pastilles].slice(0, 13 * 4).filter((_, i) => i % 13 === 0)
    .map(g => g.getAttribute('data-note'));
  assert.deepEqual(vides, ['G','D','A','E']);
});

test('le mode quiz et les dièses fonctionnent sur le manche de la basse', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const fb = doc.getElementById('fretboard-basse');
  const diese = [...fb.querySelectorAll('.note-g')].find(g => g.getAttribute('data-sharp') === '1');
  assert.equal(diese.style.display, 'none', 'les dièses sont masqués par défaut');
  doc.getElementById('btn-sharps-basse').click();
  assert.equal(diese.style.display, '', 'les dièses doivent apparaître');

  const naturelle = [...fb.querySelectorAll('.note-g')].find(g => g.getAttribute('data-sharp') === '0');
  const cercle = naturelle.querySelector('circle');
  const couleur = cercle.getAttribute('fill');
  doc.getElementById('btn-quiz-basse').click();
  assert.equal(fb.classList.contains('quiz'), true);
  assert.notEqual(cercle.getAttribute('fill'), couleur, 'la note doit être masquée en mode quiz');
  naturelle.dispatchEvent(new doc.defaultView.MouseEvent('click'));
  assert.equal(cercle.getAttribute('fill'), couleur, 'un clic doit révéler la note');
});

test('le manche de la guitare est toujours rendu après extraction du composant', () => {
  const { doc } = load();
  openTab(doc, 'guitare');
  const fb = doc.getElementById('fretboard');
  assert.equal(isVisible(fb), true);
  assert.equal(fb.querySelectorAll('.note-g').length, 6 * 13);
  doc.getElementById('btn-quiz').click();
  assert.equal(fb.classList.contains('quiz'), true);
});

test('les notes sur le manche ne portent plus la méthode en douze étapes, retirée le 21 septembre 2026', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const sec = doc.getElementById('notes-manche');
  assert.equal(isVisible(sec), true);
  assert.equal(sec.querySelectorAll('.steps li').length, 0);
  assert.doesNotMatch(sec.textContent, /15 jours/);
  assert.ok(sec.querySelector('.callout'), 'l\'encadré « Pourquoi c\'est le socle » doit rester');
});

test('chaque section de croches renvoie à sa vidéo', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const liens = [...doc.querySelectorAll('#croches .tab-block .play-link')];
  assert.equal(liens.length, 4);
  assert.deepEqual(liens.map(a => a.getAttribute('href')), [
    'https://www.youtube.com/watch?v=tKw1XWmX6Io&list=PLC717tTqpYtQ&index=1',
    'https://www.youtube.com/watch?v=-SCGU44hXRE&list=PLC717tTqpYtQ&index=2',
    'https://www.youtube.com/watch?v=Lc6dYEfX7sc&list=PLC717tTqpYtQ&index=3',
    'https://www.youtube.com/watch?v=xpMtFiDqAZI&list=PLC717tTqpYtQ&index=4',
  ]);
  /* chaque lien est bien dans le bloc de la section correspondante */
  liens.forEach((a, i) => {
    assert.equal(a.closest('.tab-block').id, 'cr-s' + (i + 1));
    assert.equal(isVisible(a), true);
    assert.equal(a.target, '_blank');
    assert.equal(a.rel, 'noopener');
  });
});

