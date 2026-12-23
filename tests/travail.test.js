'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, isVisible, openTab } = require('./helpers');

/* ============ l'accueil : quoi travailler en ce moment ============ */

test("le site s'ouvre sur « À travailler », une carte par instrument", () => {
  const { doc, jsErrors } = load();
  assert.equal(doc.title, 'À travailler · Mes fiches');
  assert.equal(doc.querySelector('.pagetab[aria-selected="true"]').dataset.page, 'travail');
  const cartes = [...doc.querySelectorAll('#a-travailler .routine-card')];
  assert.deepEqual(cartes.map(c => c.id),
    ['travail-guitare', 'travail-theorie', 'travail-voix', 'travail-chorale', 'travail-basse']);
  cartes.forEach(c => assert.equal(isVisible(c), true, c.id));
  assert.deepEqual(jsErrors, []);
});

test('chaque lien ouvre la bonne fiche, sur une section visible', () => {
  const { doc } = load();
  const liens = [...doc.querySelectorAll('#a-travailler .routine-link')];
  assert.ok(liens.length >= 5);
  for (const a of liens){
    openTab(doc, 'travail');
    a.click();
    assert.equal(doc.getElementById('page-' + a.dataset.goto).hidden, false, a.textContent);
    assert.equal(a.getAttribute('href'), '#/' + a.dataset.goto);
    assert.equal(isVisible(doc.getElementById(a.dataset.anchor)), true, a.dataset.anchor + ' introuvable ou masqué');
  }
});
