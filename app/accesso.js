/* SRT Check — accesso con l'account della Piattaforma TGI Sport: la chiave dei dati cifrati la consegna la piattaforma (app/passaggio.js). */
(function (SC) {
  'use strict';

  const $ = (id) => document.getElementById(id);

  // Un messaggio al posto di «Opening…». Riprovare è sempre un clic, mai automatico: niente giri infiniti fra pagina e piattaforma.
  function blocca(messaggio, riprovabile) {
    $('accesso-testo').hidden = true;
    $('accesso-errore').textContent = messaggio;
    $('accesso-errore').hidden = false;
    $('accesso-riprova').hidden = !riprovabile;
    $('accesso-riprova').addEventListener('click', () => location.reload());
    return new Promise(() => {});
  }

  // Copia aperta in locale: la piattaforma non la conosce, quindi la chiave si incolla a mano.
  function chiediChiave(prova) {
    return new Promise((fatto) => {
      const form = $('accesso-form'), campo = $('accesso-chiave'), errore = $('accesso-errore'), bottone = $('accesso-entra');
      $('accesso-testo').textContent = 'Paste the key to open this local copy.';
      $('accesso-campo').hidden = false;
      bottone.hidden = false;
      requestAnimationFrame(() => campo.focus());
      const invio = async (e) => {
        e.preventDefault();
        const segreto = TGIPassaggio.pulisci(campo.value);
        if (!segreto) return;
        bottone.disabled = true;
        bottone.textContent = 'Checking…';
        errore.hidden = true;
        const chiave = await prova(segreto).catch(() => null);
        bottone.disabled = false;
        bottone.textContent = 'Open';
        if (!chiave) {
          errore.textContent = 'Wrong key.';
          errore.hidden = false;
          campo.select();
          return;
        }
        form.removeEventListener('submit', invio);
        campo.value = '';
        fatto(chiave);
      };
      form.addEventListener('submit', invio);
    });
  }

  // Si risolve con la chiave dei dati quando si può usare il portale.
  async function sblocca() {
    const protezione = SC.contenuto.protezione();
    if (!protezione) return blocca('The protected content is missing: SRT Check cannot start.');
    if (!SC.cifratura.disponibile()) return blocca('This browser cannot open the protected content. Please use an up-to-date browser.');
    SC.archivio.scrivi('chiave-team', null); // la chiave che le versioni con la password ricordavano nel browser
    const prova = async (segreto) => {
      const chiave = await SC.cifratura.derivaChiave(segreto, protezione.sale, protezione.iterazioni);
      return (await SC.cifratura.chiaveValida(chiave, protezione)) ? chiave : null;
    };
    const passaggio = TGIPassaggio.crea('srt');
    let chiave;
    if (passaggio.aMano()) chiave = await chiediChiave(prova);
    else {
      let trovata;
      try {
        trovata = await TGIPassaggio.scegli(await passaggio.chiavi(), prova);
      } catch (e) {
        console.warn('Accesso dalla piattaforma non riuscito:', e);
        return blocca('Could not sign in with TGI Platform.', true);
      }
      if (!trovata) return blocca('This key does not open SRT Check: ask an administrator.', true);
      chiave = trovata.valore;
    }
    $('accesso').hidden = true;
    return chiave;
  }

  SC.accesso = { sblocca };
})(window.SC = window.SC || {});
