'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, isVisible, openTab } = require('./helpers');

const BASE = 'https://reliefapps.github.io/guitare/';

test("l'ancienne adresse #/malaguena ouvre la guitare et descend à la partition", async () => {
  const { doc, win, jsErrors } = load(BASE + '#/malaguena');
  assert.equal(doc.getElementById('page-malaguena'), null);
  assert.equal(doc.getElementById('page-guitare').hidden, false);
  assert.equal(doc.title, 'Guitare · Mes fiches');
  const vues = [];
  win.Element.prototype.scrollIntoView = function(){ vues.push(this.id); };
  if (doc.readyState !== 'complete') await new Promise(ok => win.addEventListener('load', ok));
  assert.deepEqual(vues, ['malaguena']);
  assert.deepEqual(jsErrors, []);
});

test('la section 9 de la guitare : numéro, sommaires et scrollspy', () => {
  const { doc, observers } = load();
  openTab(doc, 'guitare');
  const sec = doc.getElementById('malaguena');
  assert.equal(isVisible(sec), true);
  assert.equal(sec.querySelector('.sec-num').textContent, '9');
  for (const sel of ['#page-guitare nav.sticky', '#sidenav-links']){
    assert.equal(doc.querySelector(sel + ' a[href="#malaguena"]').textContent, '9 · Malagueña');
  }
  assert.ok(observers.some(o => o.targets.some(x => x.id === 'malaguena')));
});

test("une route inconnue retombe sur l'accueil", () => {
  for (const h of ['#/mal', '#/constructor']){
    const { doc } = load(BASE + h);
    assert.equal(doc.getElementById('page-travail').hidden, false, h);
  }
});

test('les sept onglets, dans l\'ordre', () => {
  const { doc } = load();
  assert.deepEqual([...doc.querySelectorAll('.pagetab')].map(t => t.dataset.page),
    ['travail', 'guitare', 'basse', 'chorale', 'voix', 'theorie', 'library']);
  assert.equal(doc.querySelectorAll('.page:not([hidden])').length, 1);
});

test('la partition et son téléchargement sont dans la section Malagueña', () => {
  const { doc } = load();
  openTab(doc, 'guitare');
  const viewer = doc.querySelector('#malaguena .viewer');
  assert.ok(viewer, 'visionneuse absente de la page Malagueña');
  assert.equal(isVisible(viewer), true);
  const dl = doc.querySelector('#malaguena #mal-dl');
  assert.equal(isVisible(dl), true, 'lien de téléchargement absent ou masqué');
  assert.match(dl.getAttribute('download'), /^malaguena-page-1\.webp$/);
  assert.match(dl.getAttribute('href'), /^data:image\/webp;base64,/);
});

test('les 4 pages sont empilées et visibles, pas une seule à la fois', () => {
  const { doc } = load();
  openTab(doc, 'guitare');
  const pages = [...doc.querySelectorAll('#mal-sheet .sheet-page')];
  assert.equal(pages.length, 4, 'les quatre pages doivent être dans le DOM');
  pages.forEach((f, i) => {
    assert.equal(isVisible(f), true, `page ${i+1} rendue mais pas visible`);
    const img = f.querySelector('img');
    assert.match(img.getAttribute('src'), /^data:image\/webp;base64,/);
    assert.equal(img.alt, `Malagueña — page ${i+1} sur 4`);
    assert.equal(f.querySelector('figcaption').textContent, `page ${i+1} / 4`);
  });
  /* quatre images distinctes, pas la même répétée */
  const srcs = pages.map(f => f.querySelector('img').getAttribute('src'));
  assert.equal(new Set(srcs).size, 4);
});

test('les boutons de page suivent la page courante', () => {
  const { doc } = load();
  openTab(doc, 'guitare');
  const btns = [...doc.querySelectorAll('#malaguena .pgbtn[data-p]')];
  const dl = doc.getElementById('mal-dl');
  assert.equal(btns.length, 4);
  const actif = () => btns.findIndex(b => b.getAttribute('aria-pressed') === 'true');
  assert.equal(actif(), 0);
  assert.equal(doc.getElementById('mal-prev').disabled, true, 'page 1 : « précédent » inactif');

  btns[2].click();
  assert.equal(actif(), 2);
  assert.equal(dl.getAttribute('download'), 'malaguena-page-3.webp');
  assert.match(dl.textContent, /page 3/);

  doc.getElementById('mal-next').click();
  assert.equal(actif(), 3);
  assert.equal(doc.getElementById('mal-next').disabled, true, 'page 4 : « suivant » inactif');
  doc.getElementById('mal-prev').click();
  assert.equal(actif(), 2);
});

test('les flèches du clavier ne répondent que quand la partition est à l\'écran', () => {
  const { doc, win } = load();
  const fleche = k => doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const actif = () => [...doc.querySelectorAll('#malaguena .pgbtn[data-p]')]
    .findIndex(b => b.getAttribute('aria-pressed') === 'true');

  fleche('ArrowRight');                    /* page d'accueil : aucun effet */
  assert.equal(actif(), 0);

  openTab(doc, 'guitare');
  fleche('ArrowRight');
  assert.equal(actif(), 1);
  fleche('ArrowLeft');
  assert.equal(actif(), 0);

  /* plus haut dans la fiche guitare, la partition est loin sous l'écran */
  doc.getElementById('malaguena').getBoundingClientRect = () => ({ top: 5000, bottom: 7000 });
  fleche('ArrowRight');
  assert.equal(actif(), 0);
});

test('le zoom bascule sur la feuille', () => {
  const { doc } = load();
  openTab(doc, 'guitare');
  const sheet = doc.getElementById('mal-sheet');
  const zoom = doc.getElementById('mal-zoom');
  assert.equal(sheet.classList.contains('zoom'), false);
  zoom.click();
  assert.equal(sheet.classList.contains('zoom'), true);
  assert.equal(zoom.getAttribute('aria-pressed'), 'true');
  zoom.click();
  assert.equal(sheet.classList.contains('zoom'), false);
});

test("la vidéo de référence reste sur la page", () => {
  const { doc } = load();
  openTab(doc, 'guitare');
  const f = doc.querySelector('#malaguena .video-frame iframe');
  assert.ok(f);
  assert.equal(isVisible(f), true);
  assert.match(f.getAttribute('src'), /youtube-nocookie\.com\/embed\//);
});
