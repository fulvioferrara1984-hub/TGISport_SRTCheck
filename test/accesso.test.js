// Accesso con l'account della piattaforma: che cosa fa app/accesso.js con le chiavi che arrivano (il passaggio vero è provato nel
// repository della piattaforma). Documento e passaggio finti; scegli e pulisci sono quelli veri.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vero = require('../app/passaggio.js');

const CODICE = fs.readFileSync(path.join(__dirname, '..', 'app', 'accesso.js'), 'utf8');
const A = 'a'.repeat(43), P = 'p'.repeat(43);
const IDS = ['accesso', 'accesso-form', 'accesso-testo', 'accesso-campo', 'accesso-chiave', 'accesso-errore', 'accesso-entra', 'accesso-riprova'];

function pagina({ buona = A, chiavi = async () => ({ attuale: A, precedente: '' }), aMano = false, protezione = { sale: 's', iterazioni: 1 } } = {}) {
  const el = {};
  for (const id of IDS) {
    const ascolti = {};
    el[id] = {
      hidden: !['accesso', 'accesso-form', 'accesso-testo'].includes(id), textContent: '', value: '', disabled: false, ascolti,
      addEventListener: (t, f) => { ascolti[t] = f; }, removeEventListener: (t) => { delete ascolti[t]; }, focus() {}, select() {},
    };
  }
  const p = { el, chiesto: 0, ricaricata: 0, scritti: [] };
  const window = { SC: {
    contenuto: { protezione: () => protezione },
    archivio: { scrivi: async (k, v) => { p.scritti.push([k, v]); } },
    cifratura: { disponibile: () => true, derivaChiave: async (segreto) => ({ segreto }), chiaveValida: async (k) => k.segreto === buona },
  } };
  const TGIPassaggio = { ...vero, crea: (strumento) => { p.strumento = strumento; return { aMano: () => aMano, chiavi: () => { p.chiesto++; return chiavi(); } }; } };
  new Function('window', 'document', 'TGIPassaggio', 'location', 'requestAnimationFrame', 'console', CODICE)(
    window, { getElementById: (id) => el[id] }, TGIPassaggio, { reload: () => { p.ricaricata++; } }, (f) => f(), { warn() {} });
  p.sblocca = () => window.SC.accesso.sblocca();
  return p;
}
const attendi = () => new Promise((ok) => setTimeout(ok, 5));

test('chiave attuale: entra', async () => {
  const p = pagina();
  assert.deepEqual(await p.sblocca(), { segreto: A });
  assert.equal(p.strumento, 'srt');
  assert.equal(p.el.accesso.hidden, true);
});

test('dati ancora cifrati con la chiave precedente: entra', async () => {
  assert.deepEqual(await pagina({ buona: P, chiavi: async () => ({ attuale: A, precedente: P }) }).sblocca(), { segreto: P });
});

test('la chiave ricordata dalle versioni di prima si cancella', async () => {
  const p = pagina();
  await p.sblocca();
  assert.deepEqual(p.scritti, [['chiave-team', null]]);
});

for (const [nome, opzioni, testo] of [
  ['chiave che non apre', { buona: 'altra' }, 'This key does not open SRT Check: ask an administrator.'],
  ['passaggio non riuscito', { chiavi: async () => { throw new Error('archivio'); } }, 'Could not sign in with TGI Platform.'],
]) test(nome + ': lo dice e non riparte da solo', async () => {
  const p = pagina(opzioni);
  p.sblocca();
  await attendi();
  assert.equal(p.el['accesso-errore'].textContent, testo);
  assert.equal(p.el['accesso-errore'].hidden, false);
  assert.equal(p.el['accesso-testo'].hidden, true);
  assert.equal(p.el['accesso-riprova'].hidden, false);
  assert.equal(p.el.accesso.hidden, false);
  assert.equal(p.chiesto, 1);
  assert.equal(p.ricaricata, 0);
  p.el['accesso-riprova'].ascolti.click();
  assert.equal(p.ricaricata, 1);
});

test('dati protetti mancanti: nessuna richiesta alla piattaforma', async () => {
  const p = pagina({ protezione: null });
  p.sblocca();
  await attendi();
  assert.equal(p.el['accesso-errore'].textContent, 'The protected content is missing: SRT Check cannot start.');
  assert.equal(p.el['accesso-riprova'].hidden, true);
  assert.equal(p.chiesto, 0);
});

test('copia in locale: la chiave si scrive a mano, anche incollata con un a capo', async () => {
  const p = pagina({ aMano: true });
  const entrato = p.sblocca();
  await attendi();
  assert.equal(p.chiesto, 0);
  assert.equal(p.el['accesso-testo'].textContent, 'Paste the key to open this local copy.');
  assert.equal(p.el['accesso-campo'].hidden, false);
  assert.equal(p.el['accesso-entra'].hidden, false);
  const invia = async (v) => { p.el['accesso-chiave'].value = v; await p.el['accesso-form'].ascolti.submit({ preventDefault() {} }); };
  await invia('sbagliata');
  assert.equal(p.el['accesso-errore'].textContent, 'Wrong key.');
  assert.equal(p.el['accesso-errore'].hidden, false);
  assert.equal(p.el['accesso-entra'].disabled, false);
  await invia(' ' + A.slice(0, 20) + '\n' + A.slice(20) + '\n');
  assert.deepEqual(await entrato, { segreto: A });
  assert.equal(p.el.accesso.hidden, true);
  assert.equal(p.el['accesso-chiave'].value, '');
});
