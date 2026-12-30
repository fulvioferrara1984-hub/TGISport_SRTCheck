// Pagina (index.html) con la grafica della Piattaforma TGI Sport, come Playlist Check: tema nel <head>, menu laterale,
// interruttore del tema, logo bianco e nero, font incluso; la policy della pagina resta quella di prima.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RADICE = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(RADICE, 'index.html'), 'utf8');
const VERSIONE = '16';

test('stessa versione per tutti i file della pagina', () => {
  const versioni = [...HTML.matchAll(/\?v=([0-9]+)"/g)].map((m) => m[1]);
  assert.ok(versioni.length >= 16, 'file con la versione: ' + versioni.length);
  assert.deepEqual([...new Set(versioni)], [VERSIONE]);
});

test('tema applicato nel <head>, prima del CSS', () => {
  const testa = HTML.slice(0, HTML.indexOf('</head>'));
  assert.ok(testa.includes(`<script src="app/tema.js?v=${VERSIONE}"></script>`), 'tema.js nel head');
  assert.ok(testa.indexOf('app/tema.js') < testa.indexOf('app/stile.css'), 'tema.js prima del CSS');
});

test('la policy della pagina non cambia: niente script o stili scritti nella pagina', () => {
  assert.match(HTML, /content="default-src 'self'; script-src 'self'; style-src 'self';/);
  assert.equal(/<script(?![^>]*\ssrc=)[^>]*>/.test(HTML), false, 'script senza src');
  assert.equal(/\sstyle=/.test(HTML), false, 'attributo style');
  assert.equal(/<style/.test(HTML), false, 'blocco style');
});

test('menu laterale: Workspace con Check, Build e Statistics, More con Download & guide', () => {
  const voci = [...HTML.matchAll(/<button type="button" class="voce-menu" data-vista="([a-z]+)">/g)].map((m) => m[1]);
  assert.deepEqual(voci, ['check', 'build', 'statistics', 'download']);
  const sezioni = [...HTML.matchAll(/<p class="sezione-menu">([^<]+)<\/p>/g)].map((m) => m[1]);
  assert.deepEqual(sezioni, ['Workspace', 'More']);
  const altro = HTML.slice(HTML.indexOf('<p class="sezione-menu">More</p>'), HTML.indexOf('class="piede-lato"'));
  assert.deepEqual([...altro.matchAll(/data-vista="([a-z]+)"/g)].map((m) => m[1]), ['download']);
  assert.match(HTML, />Download &amp; guide<\/button>/);
});

test('cassetto, percorso, data e sezioni della pagina', () => {
  assert.ok(HTML.includes('<aside class="lato" id="menu-laterale">'));
  assert.match(HTML, /<button type="button" class="bottone leggero apri-menu" id="apri-menu" aria-label="Open menu" aria-controls="menu-laterale" aria-expanded="false">/);
  assert.match(HTML, /<p class="percorso">SRT Check \/ <b id="percorso-vista">Check<\/b><\/p>/);
  ['velo-lato', 'oggi', 'avvisi', 'accesso', 'accesso-form', 'accesso-testo', 'accesso-campo', 'accesso-chiave', 'accesso-errore', 'accesso-entra', 'accesso-riprova']
    .forEach((id) => assert.ok(HTML.includes(`id="${id}"`), id));
  ['check', 'build', 'statistics', 'download'].forEach((v) => {
    assert.ok(HTML.includes(`<section class="vista" id="vista-${v}"`), 'vista-' + v);
    assert.ok(HTML.includes(`<div id="contenitore-${v}"></div>`), 'contenitore-' + v);
  });
  assert.ok(!/class="schede"/.test(HTML), 'le vecchie schede in alto non ci sono più');
  assert.ok(!/class="testata"/.test(HTML), 'la vecchia testata non c\'è più');
});

test('interruttore del tema nel menu e nella pagina di accesso; logo bianco e nero', () => {
  assert.equal((HTML.match(/class="bottone leggero interruttore-tema"/g) || []).length, 2);
  const accesso = HTML.slice(HTML.indexOf('id="accesso"'), HTML.indexOf('class="guscio"'));
  assert.ok(accesso.includes('interruttore-tema'), 'interruttore nella pagina di accesso');
  assert.equal((HTML.match(/src="Logo\/TGI-Sport_white\.svg"/g) || []).length, 3);
  assert.equal((HTML.match(/src="Logo\/TGI-Sport_navy\.svg"/g) || []).length, 3);
});

test('font e logo della grafica sono nel sito', () => {
  ['app/font/hanken-grotesk-latin.woff2', 'app/font/barlow-condensed-extrabold-latin.woff2', 'app/font/OFL.txt', 'app/tema.js', 'Logo/TGI-Sport_white.svg', 'Logo/TGI-Sport_navy.svg']
    .forEach((f) => assert.ok(fs.existsSync(path.join(RADICE, f)), f));
});

test('accesso con l\'account della piattaforma: niente password né Sign out, il link per tornarci', () => {
  assert.ok(HTML.indexOf('app/passaggio.js') > 0 && HTML.indexOf('app/passaggio.js') < HTML.indexOf('app/accesso.js'), 'passaggio.js prima di accesso.js');
  assert.equal(/accesso-ricorda|btn-esci|Remember on|Sign out|Sign in|password<|team password/i.test(HTML), false);
  assert.match(HTML, /<a [^>]*id="vai-piattaforma"[^>]* href="https:\/\/tgi-availability\.web\.app\/tools"[^>]*>.*TGI Platform<\/a>/);
});
