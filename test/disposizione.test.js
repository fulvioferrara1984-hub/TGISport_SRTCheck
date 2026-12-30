// Ordine e accessibilità di quello che le viste disegnano: controllato sul testo dei file, senza browser.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const leggi = (nome) => readFileSync(join(__dirname, '..', 'app', nome), 'utf8');

test('Check: esito, errori, avvisi, stringa pronta, poi riassunto e correzioni', () => {
  const js = leggi('check.js');
  const mostra = js.slice(js.indexOf('  function mostra() {'), js.indexOf('  function imposta('));
  const dove = ["'banner'", "'Errors'", "'Warnings'", "'Ready string'", 'riepilogo(r.riepilogo)', "'Automatic corrections'"].map((x) => mostra.indexOf(x));
  assert.ok(dove.every((n, i) => n > (i ? dove[i - 1] : 0)), dove.join(' '));
});

test('Statistics: il report si sceglie anche con la tastiera (campo presente, non nascosto)', () => {
  const js = leggi('statistiche.js');
  assert.match(js, /input\.className = 'carica-scelta';/);
  assert.equal(/input\.hidden/.test(js), false);
});

test('Statistics: la legenda dice con le parole che cosa sono i due colori dei pacchetti persi', () => {
  assert.match(leggi('statistiche.js'), /\[\['recuperati', 'Recovered'\], \['scartati', 'Lost for good'\]\]/);
});

test('Guida sul telefono: le righe della tabella diventano schede con il nome della colonna preso dall\'intestazione', () => {
  assert.match(leggi('guida.js'), /querySelectorAll\('thead th'\)[\s\S]*c\.dataset\.colonna = nomi\[i\]/);
  assert.match(leggi('stile.css'), /td \+ td::before \{ content: attr\(data-colonna\);/);
});
