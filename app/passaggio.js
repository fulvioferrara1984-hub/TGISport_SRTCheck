// Accesso ai tool con l'account della piattaforma (fase 7c): la metà che sta nei tool.
// L'originale è in TGISport_Piattaforma/passaggio/passaggio.js: nei tool c'è una copia identica, da non modificare lì.
// Il tool crea una coppia di chiavi usa e getta e va a /open/<strumento>#p=<pubblica>; la piattaforma controlla account e ruolo e torna
// con #tgi-chiave=<chiavi dei dati, cifrate con la pubblica>. Contratto: RSA-OAEP 2048 con SHA-256, SPKI, base64url, JSON {"a","p"}.
(function (radice, fabbrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabbrica();
  else radice.TGIPassaggio = fabbrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PIATTAFORMA = 'https://tgi-availability.web.app';
  const PIATTAFORMA_DI_PROVA = 'http://localhost:5173';
  const RISPOSTA = '#tgi-chiave=';
  const LOCALI = ['localhost', '127.0.0.1', '[::1]'];
  const RSA = { name: 'RSA-OAEP', hash: 'SHA-256' };

  function aTesto(byte) {
    let s = '';
    for (const b of new Uint8Array(byte)) s += String.fromCharCode(b);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const aByte = (testo) => Uint8Array.from(atob(testo.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

  function errore(codice, causa) {
    const e = new Error('passaggio: ' + codice);
    e.codice = codice;
    e.causa = causa;
    return e;
  }

  function crea(strumento, ambiente) {
    const mondo = ambiente || self;
    const { location, history, crypto } = mondo;
    // se il browser blocca i dati dei siti lancia già leggere sessionStorage: si legge dove l'errore è previsto
    const archivio = () => mondo.sessionStorage;
    // una voce per tool: i tool stanno sulla stessa origine, quindi in una scheda condividono sessionStorage
    const voce = 'tgi-passaggio:' + strumento;
    const inLocale = () => location.protocol === 'file:' || LOCALI.includes(location.hostname);
    const diProva = () => inLocale() && new URLSearchParams(location.search).get('passaggio') === '1';
    const aMano = () => inLocale() && !diProva();

    async function parti(ancora) {
      const coppia = await crypto.subtle.generateKey({ ...RSA, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['encrypt', 'decrypt']);
      const pubblica = aTesto(await crypto.subtle.exportKey('spki', coppia.publicKey));
      const privata = await crypto.subtle.exportKey('jwk', coppia.privateKey);
      try {
        archivio().setItem(voce, JSON.stringify({ privata, ricerca: location.search, ancora }));
      } catch (e) {
        throw errore('archivio', e);
      }
      location.replace((diProva() ? PIATTAFORMA_DI_PROVA : PIATTAFORMA) + '/open/' + strumento + '#p=' + pubblica);
      return new Promise(() => {});   // la pagina sta cambiando: chi aspetta resta in attesa
    }

    function riprendi() {
      try {
        const v = JSON.parse(archivio().getItem(voce));
        archivio().removeItem(voce);
        return v;
      } catch {
        return null;
      }
    }

    async function chiavi() {
      if (!location.hash.startsWith(RISPOSTA)) return parti(location.hash);
      const risposta = location.hash.slice(RISPOSTA.length);
      const partenza = riprendi();
      if (!partenza) return parti('');   // risposta vecchia (cronologia, segnalibro): si ricomincia da capo
      // prima di tutto l'indirizzo di prima: serve al tool, e se la risposta non si apre serve a riprovare
      history.replaceState(null, '', location.pathname + partenza.ricerca + partenza.ancora);
      try {
        const privata = await crypto.subtle.importKey('jwk', partenza.privata, RSA, false, ['decrypt']);
        const { a, p } = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(RSA, privata, aByte(risposta))));
        return { attuale: a, precedente: p };
      } catch (e) {
        throw errore('risposta', e);
      }
    }

    return { aMano, chiavi };
  }

  // la chiave attuale e, finché i dati pubblicati sono ancora quelli di prima, la precedente
  async function scegli(chiavi, prova) {
    for (const quale of ['attuale', 'precedente']) {
      const valore = chiavi[quale] ? await prova(chiavi[quale]) : null;
      if (valore) return { valore, quale };
    }
    return null;
  }

  const pulisci = (testo) => testo.replace(/\s+/g, '');

  return { PIATTAFORMA, PIATTAFORMA_DI_PROVA, crea, scegli, pulisci };
});
