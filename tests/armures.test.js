'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, isVisible, openTab } = require('./helpers');

/* ============ section 10 de la théorie : lire l'armure (cours du 1er janvier 2027) ============ */

const LETTRES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const COULEURS = { C:'#0E9594', D:'#8E44AD', E:'#2E8B57', F:'#DE4229', G:'#E67E22', A:'#2C7FB8', B:'#8D6E4B' };
const ouvre = () => { const r = load(); openTab(r.doc, 'theorie'); return r; };
const $ = (doc, id) => doc.getElementById(id);
const touche = (doc, jeu, note) => doc.querySelector(`#${jeu}-palette [data-note="${note}"]`);
const choisir = (doc, id, v) => { const e = $(doc, id); e.value = v; e.dispatchEvent(new doc.defaultView.Event('change')); };

test('la section est visible, avec ses deux jeux de cartes et sans id en double', () => {
  const { doc, jsErrors } = ouvre();
  for (const id of ['armures', 'arm-zone', 'lec-zone', 'arm-portee', 'lec-portee']) assert.equal(isVisible($(doc, id)), true, id);
  for (const e of doc.querySelectorAll('#armures [id], #armures')) assert.equal(doc.querySelectorAll(`[id="${e.id}"]`).length, 1, e.id);
  assert.equal(doc.querySelectorAll('#armures-rows .scale-row svg .signe').length, 6 + 7);
  assert.match($(doc, 'armures').textContent, /1er janvier 2027/);
  assert.deepEqual(jsErrors, []);
});

test("chaque armure contient exactement les altérations de sa gamme majeure, et suit la règle du cours", () => {
  const { win } = ouvre();
  const { ARMURES, signesDe } = win.theorie.armures;
  assert.equal(ARMURES.length, 13);
  for (const a of ARMURES){
    const signes = [...signesDe(a)];
    const gamme = [...win.theorie.gammeMajeure(a.tonique)].slice(0, 7);
    assert.deepEqual([...signes].sort(), gamme.filter(n => n.length > 1).sort(), a.tonique);
    if (a.signe === '♯') assert.equal((win.theorie.hauteur(signes.at(-1)) + 1) % 12, win.theorie.hauteur(a.tonique));
    else if (a.n > 1) assert.equal(signes.at(-2), a.tonique);
    else assert.equal(a.tonique, 'F');
  }
});

test('les signes dessinés sont posés sur la ligne de leur note', () => {
  const { win, doc } = ouvre();
  const { ARMURES, signesDe, cartes } = win.theorie.armures;
  for (const a of ARMURES){
    cartes.poser(a.id);
    const dessin = [...doc.querySelectorAll('#arm-portee .signe')];
    assert.deepEqual(dessin.map(t => LETTRES[t.dataset.pas % 7] + t.textContent), [...signesDe(a)], a.id);
    /* rien n'est coloré avant la réponse */
    dessin.forEach(t => assert.equal(t.getAttribute('fill'), 'currentColor'));
  }
});

test('répondre juste, se tromper, ou demander la réponse', () => {
  const { win, doc } = ouvre();
  const { cartes } = win.theorie.armures;
  cartes.poser('A');
  touche(doc, 'arm', 'A').click();
  assert.match($(doc, 'arm-feedback').textContent, /^✓ A majeur.*G♯.*demi-ton/);
  assert.equal($(doc, 'arm-score').textContent, '1 / 1');
  const colores = [...doc.querySelectorAll('#arm-portee .signe')].filter(t => t.getAttribute('fill') !== 'currentColor');
  assert.deepEqual(colores.map(t => t.getAttribute('fill')), [COULEURS.G]);

  cartes.poser('D♭');
  touche(doc, 'arm', 'G♭').click();
  assert.match($(doc, 'arm-feedback').textContent, /^✗ D♭ majeur.*avant-dernier/);
  assert.ok(touche(doc, 'arm', 'D♭').classList.contains('correct'));
  assert.ok(touche(doc, 'arm', 'G♭').classList.contains('wrong'));
  touche(doc, 'arm', 'D♭').click();
  assert.equal($(doc, 'arm-score').textContent, '1 / 2', 'une seule réponse par carte');

  cartes.poser('F');
  $(doc, 'arm-voir').click();
  assert.match($(doc, 'arm-feedback').textContent, /^F majeur.*par cœur/);
  assert.equal($(doc, 'arm-score').textContent, '1 / 3');
});

test('une carte ratée revient plus souvent, et jamais deux fois de suite', () => {
  const { win, doc } = ouvre();
  const { cartes } = win.theorie.armures;
  for (let i = 0; i < 2; i++){ cartes.poser('E'); touche(doc, 'arm', 'G').click(); }
  assert.equal(cartes.poids.E, 7);
  /* on tient le hasard : 18 parts sans la carte G (11 cartes à 1, E à 7) */
  cartes.poser('G');
  win.Math.random = () => 3 / 18;           /* D, A, puis E occupe les parts 2 à 9 */
  $(doc, 'arm-new').click();
  assert.equal($(doc, 'arm-zone').dataset.carte, 'E');
  win.Math.random = () => 8.5 / 18;
  cartes.poser('G');
  $(doc, 'arm-new').click();
  assert.equal($(doc, 'arm-zone').dataset.carte, 'E');
  $(doc, 'arm-new').click();
  assert.notEqual($(doc, 'arm-zone').dataset.carte, 'E');
  cartes.poser('E');
  touche(doc, 'arm', 'E').click();
  assert.equal(cartes.poids.E, 5, 'une réussite allège la carte');
});

test('chaque bouton et chaque réponse donnent les deux écritures, lettre et solfège', () => {
  const { win, doc } = ouvre();
  const FR = { C:'do', D:'ré', E:'mi', F:'fa', G:'sol', A:'la', B:'si' };
  const boutons = [...doc.querySelectorAll('#arm-palette button, #lec-palette button')];
  assert.equal(boutons.length, 13 + 7);
  for (const b of boutons){
    const n = b.dataset.note;
    assert.deepEqual([...b.children].map(s => s.textContent), [n, FR[n[0]] + n.slice(1)]);
  }
  win.theorie.armures.cartes.poser('D');
  touche(doc, 'arm', 'D').click();
  assert.match($(doc, 'arm-feedback').textContent, /D majeur \(ré majeur\).*C♯ \(do♯\)/);
  win.theorie.armures.notes.poser('30');
  touche(doc, 'lec', 'E').click();
  assert.match($(doc, 'lec-feedback').textContent, /^✓ E \(mi\)/);
});

test('le choix dièses / bémols limite les cartes et les réponses', () => {
  const { doc } = ouvre();
  const reponses = () => [...doc.querySelectorAll('#arm-palette button')].map(b => b.dataset.note);
  for (const [v, attendu] of [['♯', ['G','D','A','E','B','F♯']], ['♭', ['F','B♭','E♭','A♭','D♭','G♭','C♭']]]){
    choisir(doc, 'arm-jeu', v);
    assert.deepEqual(reponses(), attendu);
    for (let i = 0; i < 30; i++){
      assert.ok(attendu.includes($(doc, 'arm-zone').dataset.carte));
      $(doc, 'arm-new').click();
    }
  }
});

test('les notes de la portée : la bonne lettre, sans couleur qui vend la mèche', () => {
  const { win, doc } = ouvre();
  const { notes } = win.theorie.armures;
  const attendu = { 28:'C', 29:'D', 30:'E', 31:'F', 32:'G', 33:'A', 34:'B', 35:'C', 36:'D', 37:'E', 38:'F', 39:'G', 40:'A' };
  for (const [pas, lettre] of Object.entries(attendu)){
    notes.poser(pas);
    const tete = () => doc.querySelector('#lec-portee .tete');
    assert.equal(tete().dataset.pas, pas);
    assert.equal(tete().getAttribute('fill'), 'currentColor');
    assert.equal(doc.querySelectorAll('#lec-portee .supp').length, pas === '28' || pas === '40' ? 1 : 0);
    touche(doc, 'lec', lettre).click();
    assert.match($(doc, 'lec-feedback').textContent, new RegExp('^✓ ' + lettre));
    assert.equal(tete().getAttribute('fill'), COULEURS[lettre]);
  }
  /* la tête du G tombe sur la ligne autour de laquelle la clé s'enroule, la 2ᵉ */
  notes.poser('32');
  assert.equal(doc.querySelector('#lec-portee .tete').getAttribute('cy'), doc.querySelectorAll('#lec-portee .ligne')[3].getAttribute('y1'));
  choisir(doc, 'lec-jeu', '');
  for (let i = 0; i < 40; i++){
    const pas = +$(doc, 'lec-zone').dataset.carte;
    assert.ok(pas >= 30 && pas <= 38, 'hors des cinq lignes : ' + pas);
    $(doc, 'lec-new').click();
  }
});
