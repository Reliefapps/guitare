'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, isVisible, openTab } = require('./helpers');

/* Le cours du 1er décembre 2026 : l'alternance index–majeur (fichier
   03_PluckingHand, pages 13 à 15), les notes de passage des pistes 4 et 5,
   et le mode dorien dans la théorie. */

const CHROMA = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const NOTE_COLORS = { C:'#0E9594', D:'#8E44AD', E:'#2E8B57', F:'#DE4229',
                      G:'#E67E22', A:'#2C7FB8', B:'#8D6E4B' };
const CORDES = ['G','D','A','E'];

function hauteur(nom){
  let h = CHROMA.indexOf(nom[0]);
  for (const c of nom.slice(1)){
    if (c === '♯') h += 1;
    if (c === '♭') h -= 1;
  }
  return ((h % 12) + 12) % 12;
}

/* une tablature relue depuis le SVG : « corde + case », de gauche à droite */
function lireTab(svg){
  return [...svg.querySelectorAll('text')]
    .filter(t => t.getAttribute('text-anchor') === 'middle'
              && +t.getAttribute('font-size') === 12.5
              && /^\d+$/.test(t.textContent) && +t.getAttribute('y') > 30)
    .sort((a, b) => a.getAttribute('x') - b.getAttribute('x'))
    .map(t => ({ corde: CORDES[Math.round((+t.getAttribute('y') - 34) / 20)],
                 fret: +t.textContent, fill: t.getAttribute('fill') }));
}
const doigts = svg => [...svg.querySelectorAll('text')]
  .filter(t => +t.getAttribute('font-size') === 10.5).map(t => +t.textContent);
const accordsDe = svg => [...svg.querySelectorAll('text')]
  .filter(t => t.getAttribute('y') === '18').map(t => t.textContent);

/* le motif : grave, aigu, grave, grave · aigu, grave, aigu, aigu */
const MOTIF = [0,1,0,0,1,0,1,1];
const mesure = (bas, haut, bas2, haut2) => MOTIF.map((h, i) =>
  i >= 4 && bas2 ? [bas2, haut2][h] : [bas, haut][h]);

/* la feuille, relue sur les pages 13 à 15 : une ligne par portée de la fiche */
const FEUILLE = {
  '5':  { lignes:[[ mesure('A5','D7') ]], doigts:[] },
  '6':  { lignes:[[ mesure('A5','D7'), mesure('D5','G7') ], [ mesure('A5','D7'), mesure('E5','A7') ]],
          accords:[['D5','G5'], ['D5','A5']], doigts:[1,3,1,3] },
  '7':  { lignes:[[ mesure('A5','D7'), mesure('D3','G5') ], [ mesure('A3','D5'), mesure('E3','A5') ]],
          accords:[['D5','F5'], ['C5','G5']], doigts:[1,3,1,3] },
  '8':  { lignes:[[ mesure('A5','D7'), mesure('A8','D10','A10','D12') ],
                  [ mesure('A5','D7'), mesure('A1','D3','A3','D5') ]],
          accords:[['D5','F5','G5'], ['D5','B♭5','C5']], doigts:[1,3,1,3] },
  '9':  { lignes:[[ mesure('A5','G7') ]], doigts:[] },
  '10': { lignes:[[ mesure('A5','G7'), mesure('A3','G5') ], [ mesure('E3','D5'), mesure('E5','D7') ]],
          accords:[['D5','C5'], ['G5','A5']], doigts:[1,3,1,3] },
  '11': { lignes:[[ mesure('A5','G7'), mesure('E1','D3','E3','D5') ], [ mesure('A1','G3','A3','G5') ]],
          accords:[['D5','F5','G5'], ['B♭5','C']], doigts:[1,4,1,4] },
};

test('la section 14 est masquée hors de la basse, rendue et visible dedans', () => {
  const { doc, jsErrors } = load();
  assert.deepEqual(jsErrors.map(e => e.message), []);
  const sec = doc.getElementById('alternance');
  assert.equal(sec.closest('.page').id, 'page-basse');
  assert.equal(isVisible(sec), false);
  openTab(doc, 'basse');
  assert.equal(isVisible(sec), true);
  assert.equal(sec.querySelector('.sec-num').textContent, '14');
  assert.match(sec.querySelector('.hint').textContent, /1er décembre 2026/);
  assert.match(sec.querySelector('.hint').textContent, /03_PluckingHand/);
  const blocs = [...doc.querySelectorAll('#alternance-list .tab-block')];
  assert.deepEqual(blocs.map(b => b.id), ['al-5','al-6','al-7','al-8','al-9','al-10','al-11']);
  blocs.forEach(b => assert.equal(isVisible(b), true, b.id));
  /* on commence par le #5 */
  assert.deepEqual([...doc.querySelectorAll('#alternance-list .tab-block.prio')].map(b => b.id), ['al-5']);
  /* la règle : jamais le même doigt, même au changement de corde */
  assert.match(sec.querySelector('.rule').textContent, /sans exception/);
  assert.match(sec.querySelector('.rule').textContent, /changes? de corde/);
});

test('les sept exercices reproduisent la feuille, corde par corde et case par case', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  for (const [id, f] of Object.entries(FEUILLE)){
    const svgs = [...doc.querySelectorAll(`#al-${id} .tab-scroll svg`)];
    assert.equal(svgs.length, f.lignes.length, `#${id} : nombre de lignes`);
    svgs.forEach((svg, i) => {
      assert.deepEqual(lireTab(svg).map(n => n.corde + n.fret), f.lignes[i].flat(), `#${id}, ligne ${i + 1}`);
      if (f.accords) assert.deepEqual(accordsDe(svg), f.accords[i], `#${id}, accords ligne ${i + 1}`);
    });
    /* les doigtés main gauche : seulement ceux que la feuille écrit */
    assert.deepEqual(svgs.flatMap(doigts), f.doigts, `#${id} : doigtés`);
  }
});

test('chaque note est colorée selon sa hauteur réelle, et le motif garde deux notes par accord', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  for (const svg of doc.querySelectorAll('#alternance-list .tab-scroll svg')){
    for (const n of lireTab(svg)){
      const h = (CHROMA.indexOf(n.corde) + n.fret) % 12;
      const nom = Object.keys(NOTE_COLORS).find(k => NOTE_COLORS[k] === n.fill);
      assert.ok(nom, 'couleur inconnue ' + n.fill);
      /* la couleur suit la lettre : la note jouée doit être cette lettre, ou son altération */
      assert.ok([0, 1, 11].includes((h - hauteur(nom) + 12) % 12), `${n.corde}${n.fret} coloré ${nom}`);
    }
  }
  /* quinte puis octave : #5 sépare D et A de sept demi-tons, #9 D et D de douze */
  const VIDE = { E:0, A:5, D:10, G:15 };   /* hauteur absolue des cordes à vide */
  const abs = n => VIDE[n.corde] + n.fret;
  const [d, a] = lireTab(doc.querySelector('#al-5 svg'));
  assert.equal(abs(a) - abs(d), 7);
  const [o1, o2] = lireTab(doc.querySelector('#al-9 svg'));
  assert.equal(abs(o2) - abs(o1), 12);
  /* les mesures répétées portent leur « ×2 » */
  for (const id of ['5', '9']){
    assert.ok([...doc.querySelectorAll(`#al-${id} svg text`)].some(t => t.textContent === '×2'), '#' + id);
  }
});

test('sommaires : la section 14 et ses exercices, les notes de passage des pistes 4 et 5', () => {
  const { doc } = load();
  const collant = [...doc.querySelectorAll('#page-basse nav.sticky a')];
  assert.equal(collant.at(-1).getAttribute('href'), '#alternance');
  assert.equal(collant.at(-1).textContent, '14 · L\'alternance index–majeur');
  const lateral = [...doc.querySelectorAll('#sidenav-links-basse a')].map(a => a.getAttribute('href'));
  for (const h of ['#passage-4', '#passage-5', '#alternance', '#al-5', '#al-11']) assert.ok(lateral.includes(h), h);
  lateral.forEach(h => assert.ok(doc.querySelector(h), h + ' ne mène nulle part'));
});

test('exercice 4 en B dorien : les notes de passage de la note du cours', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  for (const id of ['passage-4', 'passage4', 'passage-5', 'passage5']){
    assert.equal(isVisible(doc.getElementById(id)), true, id);
    assert.equal(doc.getElementById(id).closest('section').id, 'accompagner');
  }
  assert.equal(doc.getElementById('passage4-gamme').textContent, 'B · C♯ · D · E · F♯ · G♯ · A');
  const lignes = sel => [...doc.querySelectorAll(sel + ' tr')].map(tr =>
    [tr.cells[0].textContent, tr.cells[1].textContent, tr.querySelector('.cible').textContent]);
  /* D (C♯ E) · F♯m (E G♯) · E (F♯ D) · Bm (A C♯) */
  assert.deepEqual(lignes('#passage4-corps'), [
    ['Bm → D',   'C♯ E', 'C♯'],
    ['D → F♯m',  'E G♯', 'E'],
    ['F♯m → E',  'F♯ D', 'F♯'],
    ['E → Bm',   'A C♯', 'A'],
  ]);
  /* chaque note de passage appartient à B dorien et touche presque l'accord visé */
  const gamme = ['B','C♯','D','E','F♯','G♯','A'].map(hauteur);
  for (const tr of doc.querySelectorAll('#passage4-corps tr')){
    const vers = tr.cells[0].textContent.split(' → ')[1].replace('m', '');
    for (const b of tr.cells[1].querySelectorAll('b')){
      assert.ok(gamme.includes(hauteur(b.textContent)), b.textContent + ' hors de B dorien');
      const ecart = Math.abs(hauteur(b.textContent) - hauteur(vers)) % 12;
      assert.ok([1, 2, 10, 11].includes(ecart), `${b.textContent} n'est pas voisin de ${vers}`);
      assert.equal(b.getAttribute('style'), `color:${NOTE_COLORS[b.textContent[0]]}`);
    }
  }
  assert.match(doc.getElementById('passage-4').nextElementSibling.textContent, /1er décembre 2026/);
});

test('exercice 5 : la fondamentale deux fois, la note de passage au troisième coup', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const lignes = [...doc.querySelectorAll('#passage5-corps tr')].map(tr =>
    [tr.cells[0].textContent, tr.cells[1].textContent]);
  assert.deepEqual(lignes, [['F → Gm', 'A'], ['Gm → B♭', 'C'], ['B♭ → C', 'D'], ['C → F', 'G E']]);
  assert.match(doc.querySelector('#passage5-corps').textContent, /F F A · G G/);
  /* on dit B♭, pas A♯ */
  assert.match(doc.getElementById('passage-retour').textContent, /B♭, pas A♯/);
});

test('la théorie explique le dorien, et B dorien a les notes de A majeur', () => {
  const { doc, win } = load();
  const sec = doc.getElementById('modes');
  assert.equal(sec.closest('.page').id, 'page-theorie');
  assert.equal(isVisible(sec), false);
  openTab(doc, 'theorie');
  assert.equal(isVisible(sec), true);
  assert.equal(sec.querySelector('.sec-num').textContent, '9');
  assert.match(sec.querySelector('.hint').textContent, /1er décembre 2026/);
  const cartes = [...doc.querySelectorAll('#modes-rows .scale-row')];
  assert.deepEqual(cartes.map(c => c.id),
    ['mode-c-majeur', 'mode-d-dorien', 'mode-a-eolien', 'mode-a-majeur', 'mode-b-dorien']);
  const notes = id => [...doc.querySelectorAll(`#${id} .scale-note`)].map(n => n.textContent);
  const ints = id => [...doc.querySelectorAll(`#${id} .scale-int`)].map(n => n.firstChild.textContent);
  assert.deepEqual(notes('mode-d-dorien'), ['D','E','F','G','A','B','C','D']);
  assert.deepEqual(notes('mode-b-dorien'), ['B','C♯','D','E','F♯','G♯','A','B']);
  assert.deepEqual(notes('mode-a-eolien'), ['A','B','C','D','E','F','G','A']);
  /* le dorien : W H W W W H W, la même formule quel que soit le point de départ */
  for (const id of ['mode-d-dorien', 'mode-b-dorien']) assert.deepEqual(ints(id), ['W','H','W','W','W','H','W']);
  assert.deepEqual(ints('mode-a-eolien'), ['W','H','W','W','H','W','W']);
  assert.deepEqual(ints('mode-a-majeur'), ['W','W','H','W','W','W','H']);
  /* B dorien et A majeur partagent leurs sept notes */
  assert.deepEqual([...new Set(notes('mode-b-dorien'))].sort(), [...new Set(notes('mode-a-majeur'))].sort());
  /* rappel pentatonique tel que dit en cours */
  assert.match(sec.textContent, /retire les degrés 2 et 6/);
  assert.match(sec.textContent, /retire les degrés 4 et 7/);
  assert.ok(win.__modes);
});

test('les liens croisés basse ↔ théorie ouvrent la bonne section', () => {
  const { doc } = load();
  openTab(doc, 'basse');
  const versModes = doc.querySelector('#routine .routine-link[data-anchor="modes"]');
  versModes.click();
  assert.equal(isVisible(doc.getElementById('modes')), true);
  assert.equal(isVisible(doc.getElementById('routine')), false);
  doc.querySelector('#modes-piste4 a[data-goto="basse"]').click();
  assert.equal(isVisible(doc.getElementById('passage-4')), true);
});
