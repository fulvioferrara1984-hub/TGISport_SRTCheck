// Grafica come la Piattaforma TGI Sport (come Playlist Check): i due temi di app/stile.css sono leggibili (contrasto WCAG)
// e fuori dai loro blocchi non resta nessun colore scritto a mano.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'app', 'stile.css'), 'utf8');
const SCURO = ':root {', CHIARO = ':root[data-tema="chiaro"] {';

// il blocco che inizia con l'intestazione data, fino alla sua graffa di chiusura
function blocco(intestazione) {
  const da = css.indexOf(intestazione);
  return da < 0 ? '' : css.slice(da, css.indexOf('\n}', da) + 2);
}
const variabili = (testo) => Object.fromEntries([...testo.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const temi = { scuro: variabili(blocco(SCURO)), chiaro: { ...variabili(blocco(SCURO)), ...variabili(blocco(CHIARO)) } };

function colore(v) {
  assert.ok(v, 'variabile mancante');
  const h = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
  if (h) {
    const x = h[1].length === 3 ? [...h[1]].map((c) => c + c).join('') : h[1];
    return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16), 1];
  }
  const r = /^rgba?\(([^)]+)\)$/.exec(v);
  assert.ok(r, 'colore non leggibile: ' + v);
  const [a, b, c, d] = r[1].split(',').map((n) => Number(n.trim()));
  return [a, b, c, d === undefined ? 1 : d];
}
// un colore trasparente si mescola sul fondo che ha sotto
const sopra = (c, fondo) => [0, 1, 2].map((i) => c[i] * c[3] + fondo[i] * (1 - c[3])).concat(1);
const luce = (c) => {
  const f = (x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
function contrasto(t, testo, fondo) {
  const f = sopra(colore(t[fondo]), colore(t['--pannello']));
  const c = sopra(colore(t[testo]), f);
  const [a, b] = [luce(c), luce(f)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

const TESTI = [
  ['--inchiostro', ['--sfondo', '--pannello', '--lato', '--campo', '--intestazione-tabella']],
  ['--inchiostro-2', ['--sfondo', '--pannello', '--lato', '--intestazione-tabella']],
  ['--link', ['--pannello', '--sfondo']],
  ['--accento-scuro', ['--accento-tenue']],
  ['--ok', ['--ok-tenue', '--pannello']], ['--attenzione', ['--attenzione-tenue']], ['--errore', ['--errore-tenue', '--pannello']], ['--grigio', ['--grigio-tenue']],
  ['--su-accento', ['--accento', '--accento-sopra']],
];

for (const [nome, t] of Object.entries(temi)) {
  test(`tema ${nome}: testi leggibili, almeno 4,5:1 sopra i loro fondi`, () => {
    for (const [testo, fondi] of TESTI) for (const fondo of fondi) {
      const r = contrasto(t, testo, fondo);
      assert.ok(r >= 4.5, `${testo} su ${fondo}: ${r.toFixed(2)}`);
    }
  });
  test(`tema ${nome}: testi tenui e accento almeno 3:1 sulle schede`, () => {
    assert.ok(contrasto(t, '--inchiostro-3', '--pannello') >= 3);
    assert.ok(contrasto(t, '--accento', '--pannello') >= 3);
  });
  test(`tema ${nome}: dichiara color-scheme, così i comandi del browser seguono il tema`, () => {
    assert.match(blocco(nome === 'scuro' ? SCURO : CHIARO), /color-scheme:\s*(dark|light);/);
  });
}

test('le variabili della Piattaforma hanno gli stessi valori', () => {
  const comuni = { '--sfondo': ['#0b1236', '#ededea'], '--pannello': ['#18214a', '#ffffff'], '--lato': ['#0b1236', '#ffffff'],
    '--inchiostro': ['#ffffff', '#0b1236'], '--accento': ['#00f2ff', '#0060ff'], '--errore': ['#ff6f5e', '#b82a19'], '--ok': ['#d4ff3b', '#3f6b12'] };
  for (const [v, [s, c]] of Object.entries(comuni)) {
    assert.equal(temi.scuro[v], s, v + ' nello scuro');
    assert.equal(temi.chiaro[v], c, v + ' nel chiaro');
  }
  assert.equal(temi.scuro['--raggio'], '14px');
});

test('il pulsante principale sotto il mouse usa il suo fondo', () => {
  assert.match(css, /button\.primario:hover[^{]*\{ background: var\(--accento-sopra\); \}/);
});

test('fuori dai due temi non ci sono colori scritti a mano', () => {
  const resto = css.replace(blocco(SCURO), '').replace(blocco(CHIARO), '');
  assert.deepEqual(resto.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|:\s*(white|black|red|blue|green|gr[ae]y|orange|purple|yellow)\b/gi) || [], []);
});

// solo SRT Check: linee e barre dei grafici di Statistics (almeno 3:1 sulla scheda) e testo sul fondo dei blocchi di codice
for (const [nome, t] of Object.entries(temi)) {
  test(`tema ${nome}: grafici visibili sulla scheda e codice leggibile sul suo fondo`, () => {
    for (const v of ['--serie-rtt', '--serie-buffer', '--accento', '--attenzione', '--errore', '--inchiostro-3']) {
      const r = contrasto(t, v, '--pannello');
      assert.ok(r >= 3, `${v} sulla scheda: ${r.toFixed(2)}`);
    }
    assert.ok(contrasto(t, '--inchiostro', '--codice') >= 4.5, 'testo sul fondo del codice');
  });
}

test('var(--ombra) non si somma ad altre ombre: nello scuro vale none e annullerebbe tutta la regola', () => {
  const regole = [...css.matchAll(/box-shadow:([^;]+);/g)].map((m) => m[1].trim()).filter((v) => /var\(--ombra\)/.test(v));
  assert.deepEqual(regole.filter((v) => v !== 'var(--ombra)'), []);
});

test('un campo senza nota sotto non si allunga per pareggiare quello accanto (Build: Port e Stream ID)', () => {
  const r = /\n\.campo \{([^}]*)\}/.exec(css);
  assert.ok(r, 'regola .campo');
  assert.match(r[1], /align-content: start;/);
});

test('Statistics: nei riquadri dei numeri etichetta, numero e dettaglio stanno sempre nello stesso ordine', () => {
  const r = /\n\.totale \{([^}]*)\}/.exec(css);
  assert.ok(r, 'regola .totale');
  assert.match(r[1], /align-content: start;/);
  assert.match(css, /\.totale span \{ order: 1;/);
  assert.match(css, /\.totale b \{ order: 2;/);
  assert.match(css, /\.totale small \{ order: 3;/);
});

test('Statistics: sette numeri riempiono due righe da quattro, perché il primo occupa due colonne', () => {
  assert.match(css, /\n\.totali \{ display: grid; grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/);
  assert.match(css, /\.totale:first-child \{ grid-column: span 2; \}/);
});

test('telefono: come nella Piattaforma la barra perde la data, così il percorso resta su una riga', () => {
  const stretti = [...css.matchAll(/@media \(max-width: 720px\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join('\n');
  assert.match(stretti, /\.oggi \{ display: none; \}/);
  const percorso = /\n\.percorso \{([^}]*)\}/.exec(css);
  assert.ok(percorso, 'regola .percorso');
  assert.match(percorso[1], /white-space: nowrap;/);
  assert.match(percorso[1], /text-overflow: ellipsis;/);
});

// Comandi: un'altezza sola per pulsanti, campi e menu; sul telefono è quella di un dito.
test('pulsanti, campi e menu hanno la stessa altezza, 44 px sul telefono', () => {
  assert.equal(temi.scuro['--comando'], '36px');
  for (const regola of [/\n\.bottone, button\.primario \{([^}]*)\}/, /\ninput\[type="text"\], [^{]*select, textarea \{([^}]*)\}/]) {
    const r = regola.exec(css);
    assert.ok(r, 'regola mancante: ' + regola);
    assert.match(r[1], /min-height: var\(--comando\);/);
  }
  assert.match(css, /@media \(max-width: 720px\) \{[\s\S]*?:root \{ --comando: 44px;/);
});

test('l\'unità dei grafici non passa in maiuscolo con il titolo: Mb/s non diventa MB/S', () => {
  assert.match(css, /\n\.unita \{[^}]*text-transform: none;/);
});
