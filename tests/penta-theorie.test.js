'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, isVisible, openTab } = require('./helpers');

/* ============ la section 5 de l'onglet théorie : la pentatonique ============ */

const CHROMA = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
/* hauteur d'un nom écrit, altérations comprises (# ou ♯, b ou ♭) */
function hauteur(nom){
  let h = CHROMA.indexOf(nom[0]);
  for (const c of nom.slice(1)){
    if (c === '#' || c === '♯') h += 1;
    if (c === 'b' || c === '♭') h -= 1;
  }
  return ((h % 12) + 12) % 12;
}
/* le nom de la palette (à dièses) qui sonne comme la note épelée */
const surPalette = nom => CHROMA[hauteur(nom)];
const ouvre = () => { const r = load(); openTab(r.doc, 'theorie'); return r; };
/* les recettes exposées par la page, recopiées dans des tableaux de ce côté-ci
   (deepEqual strict refuse les tableaux venus d'un autre contexte) */
const th = win => ({
  penta: (r, t) => [...win.theorie.penta(r, t)],
  gammeMineure: r => [...win.theorie.gammeMineure(r)],
});

test('la section 5 et son entrée de sommaire sont visibles dans Théorie, et nulle part ailleurs', () => {
  const { doc } = load();
  const sec = doc.getElementById('penta');
  const lien = doc.querySelector('#page-theorie nav.sticky a[href="#penta"]');
  assert.ok(sec, 'section #penta absente');
  assert.ok(lien, 'entrée de sommaire absente');
  assert.equal(lien.textContent, '5 · La pentatonique');
  /* page d'accueil au chargement : masquée */
  assert.equal(isVisible(sec), false);
  assert.equal(isVisible(lien), false);
  for (const page of ['basse', 'guitare', 'library']){
    openTab(doc, page);
    assert.equal(isVisible(sec), false, 'section visible depuis ' + page);
    assert.equal(isVisible(lien), false, 'sommaire visible depuis ' + page);
  }
  openTab(doc, 'theorie');
  assert.equal(isVisible(sec), true);
  assert.equal(isVisible(lien), true);
  assert.equal(sec.querySelector('.sec-num').textContent, '5');
  assert.equal(sec.querySelector('h2').textContent, 'La pentatonique');
  /* le jeu de la relative et l'encadré de liens, dans l'ordre —
     « barre les intruses » et « trouve la penta » sont passés dans le jeu complet de la section 2,
     « où poser la boîte » a été retiré le 23 décembre 2026 */
  assert.equal(doc.getElementById('box-zone'), null);
  const ordre = [...sec.querySelectorAll('.prog-card, .callout')].map(n => n.id || n.className);
  assert.deepEqual(ordre, ['rel-zone', 'callout']);
  assert.equal(doc.getElementById('intrus-zone'), null);
  assert.equal(doc.getElementById('pj-zone'), null);
});

test('la recette de la pentatonique épelle une lettre par degré', () => {
  const { win } = ouvre();
  const { penta, gammeMineure } = th(win);
  assert.deepEqual(penta('A', 'mineur'), ['A','C','D','E','G']);
  assert.deepEqual(penta('C', 'majeur'), ['C','D','E','G','A']);
  assert.deepEqual(penta('G', 'mineur'), ['G','B♭','C','D','F']);
  assert.deepEqual(penta('E', 'mineur'), ['E','G','A','B','D']);
  assert.deepEqual(penta('D', 'mineur'), ['D','F','G','A','C']);
  assert.deepEqual(penta('F♯', 'mineur'), ['F♯','A','B','C♯','E']);
  assert.deepEqual(penta('D♭', 'majeur'), ['D♭','E♭','F','A♭','B♭']);
  /* la gamme complète aussi : G mineur prend un B♭ et un E♭, jamais A♯ ni D♯ */
  assert.deepEqual(gammeMineure('G'), ['G','A','B♭','C','D','E♭','F']);
  assert.deepEqual(gammeMineure('C♯'), ['C♯','D♯','E','F♯','G♯','A','B']);
});

test('5.1 — A mineur, puis la même gamme avec B et F barrés', () => {
  const { doc } = ouvre();
  const card = doc.getElementById('penta-am');
  assert.equal(isVisible(card), true);
  const lignes = [...card.querySelectorAll('.scale-line')];
  assert.equal(lignes.length, 2);
  const notes = l => [...l.querySelectorAll('.scale-note')].map(n => n.textContent);
  const off   = l => [...l.querySelectorAll('.scale-note.off')].map(n => n.textContent);
  const ints  = l => [...l.querySelectorAll('.scale-int')].map(n => n.firstChild.textContent);
  /* la gamme complète, W et H comme en section 1, B et F retirés */
  assert.deepEqual(notes(lignes[0]), ['A','B','C','D','E','F','G','A']);
  assert.deepEqual(off(lignes[0]), ['B','F']);
  assert.deepEqual(ints(lignes[0]), ['W','H','W','W','H','W','W']);
  /* ce qui reste : cinq notes, plus aucun demi-ton */
  assert.deepEqual(notes(lignes[1]), ['A','C','D','E','G','A']);
  assert.deepEqual(off(lignes[1]), []);
  assert.deepEqual(ints(lignes[1]), ['W+H','W','W','W+H','W']);
  /* Am7 + D, et la formule posée sur E, D et G */
  const seqs = [...doc.querySelectorAll('#penta .seq')].map(sq => [
    sq.querySelector('.seq-chord').textContent,
    [...sq.querySelectorAll('b')].map(b => b.textContent).join(' ')]);
  assert.deepEqual(seqs, [
    ['A mineur penta', 'A C D E G'], ['= Am7 + D', 'A C E G D'],
    ['Em', 'E G A B D'], ['Dm', 'D F G A C'], ['Gm', 'G B♭ C D F']]);
  const txt = doc.getElementById('penta').textContent;
  assert.match(txt, /1 · ♭3 · 4 · 5 · ♭7/);
  assert.match(txt, /1 · 2 · 3 · 5 · 6/);
});

/* ------------ 5.2 la relative ------------ */

test('5.2 — une penta est affichée, la relative est un ton et demi plus haut ou plus bas', () => {
  const { doc, win } = ouvre();
  const zone = doc.getElementById('rel-zone');
  assert.equal(isVisible(zone), true);
  const { root, type, cible } = zone.dataset;
  assert.ok(['mineur', 'majeur'].includes(type));
  assert.equal(hauteur(cible), (hauteur(root) + (type === 'mineur' ? 3 : 9)) % 12);
  assert.deepEqual([...doc.querySelectorAll('#rel-notes .scale-note')].map(n => n.textContent),
    th(win).penta(root, type));
  assert.match(doc.getElementById('rel-prompt').textContent,
    type === 'mineur' ? /majeure/ : /mineure/);
  const palette = [...doc.querySelectorAll('#rel-palette button')];
  assert.equal(palette.length, 12);
  assert.ok(palette.some(b => b.dataset.note === cible));
  assert.equal(isVisible(doc.getElementById('rel-compare')), false);

  doc.querySelector(`#rel-palette [data-note="${cible}"]`).click();
  const feedback = doc.getElementById('rel-feedback');
  assert.match(feedback.textContent, /✓/);
  assert.equal(doc.getElementById('rel-score').textContent, '1 / 1');
  assert.equal(palette.every(b => b.disabled), true);
  /* les deux gammes côte à côte : les mêmes cinq notes */
  const compare = doc.getElementById('rel-compare');
  assert.equal(isVisible(compare), true);
  const lignes = [...compare.querySelectorAll('.rel-line')];
  assert.equal(lignes.length, 2);
  const notes = l => [...l.querySelectorAll('.scale-note')].map(n => n.textContent);
  assert.match(lignes[0].textContent, new RegExp('^' + root.replace('♯', '♯')));
  assert.match(lignes[1].textContent, new RegExp('^' + cible));
  assert.deepEqual([...notes(lignes[0])].sort(), [...notes(lignes[1])].sort());
});

test('5.2 — une mauvaise réponse montre la bonne, une nouvelle question repart de zéro', () => {
  const { doc } = ouvre();
  const zone = doc.getElementById('rel-zone');
  const mauvaise = [...doc.querySelectorAll('#rel-palette button')]
    .find(b => b.dataset.note !== zone.dataset.cible);
  mauvaise.click();
  const feedback = doc.getElementById('rel-feedback');
  assert.match(feedback.textContent, new RegExp("✗ C'était " + zone.dataset.cible));
  assert.equal(mauvaise.classList.contains('wrong'), true);
  assert.equal(doc.querySelector(`#rel-palette [data-note="${zone.dataset.cible}"]`)
    .classList.contains('correct'), true);
  assert.equal(doc.getElementById('rel-score').textContent, '0 / 1');
  assert.equal(isVisible(doc.getElementById('rel-compare')), true);

  doc.getElementById('rel-new').click();
  assert.equal(feedback.textContent, '');
  assert.equal(isVisible(doc.getElementById('rel-compare')), false);
  assert.equal([...doc.querySelectorAll('#rel-palette button')].every(b => !b.disabled), true);
  assert.equal(doc.getElementById('rel-score').textContent, '0 / 1');
});

/* ------------ 5.3 les liens ------------ */

test('5.3 — l\'encadré mène aux formes de la basse et aux gammes de La, sans recharger', () => {
  const { doc } = ouvre();
  const callout = doc.querySelector('#penta .callout');
  assert.match(callout.textContent, /joue la gamme de A mineur complète, puis la même en sautant B et F/);
  const versBasse = callout.querySelector('a[data-goto="basse"][data-anchor="pentatonique"]');
  assert.ok(versBasse, 'lien vers les six formes absent');
  versBasse.click();
  assert.equal(doc.getElementById('page-basse').hidden, false);
  assert.equal(doc.getElementById('page-theorie').hidden, true);
  assert.equal(isVisible(doc.getElementById('pentatonique')), true);

  openTab(doc, 'theorie');
  /* les gammes de La sont dans la même page désormais : un simple lien d'ancre */
  const versGammes = callout.querySelector('a[href="#gammes"]');
  assert.ok(versGammes, 'lien vers les gammes de La absent');
  assert.equal(isVisible(doc.getElementById('gammes')), true);
});

test('le jeu de la relative n\'interfère pas avec le jeu complet', () => {
  const { doc } = ouvre();
  const zone = doc.getElementById('rel-zone');
  doc.querySelector(`#rel-palette [data-note="${zone.dataset.cible}"]`).click();
  assert.equal(doc.getElementById('rel-score').textContent, '1 / 1');
  assert.equal(doc.getElementById('jeu-score').textContent, '');
  assert.equal(doc.querySelectorAll('#jeu-slots .quiz-slot.filled').length, 0);
  assert.equal(doc.querySelector('#jeu-palette button').disabled, false);
});
