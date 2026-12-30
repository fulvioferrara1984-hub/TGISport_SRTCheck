/* SRT Check — scheda Statistics: legge il report del test di stabilità (solo nel browser) e lo spiega. */
(function (SC) {
  'use strict';

  const GIUDIZI = {
    stable: { titolo: 'Stable', classe: 'verde' },
    unstable: { titolo: 'Unstable', classe: 'rosso' },
    'not-working': { titolo: 'Not working', classe: 'rosso' },
  };

  // disegni fissi del riquadro: foglio finché non c'è un report, spunta quando è stato letto
  const icona = (classe, tratti) => `<svg class="icona ${classe}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${tratti}</svg>`;
  const ICONE = icona('solo-vuoto', '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M8.5 14l2 2 2-4 3 5"/>')
    + icona('solo-pronto', '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16 9.8"/>');

  function avvia(contenitore) {
    const { el } = SC.check.interfaccia;

    const carica = el('label', 'carica');
    const input = el('input');
    input.type = 'file';
    input.accept = '.jsonl,.json,.txt';
    input.className = 'carica-scelta'; // invisibile ma presente: si raggiunge con la tastiera
    const icone = document.createElement('template');
    icone.innerHTML = ICONE;
    const nomeFile = el('span', 'carica-file', 'Drop the file here or click to choose it');
    const errore = el('span', 'carica-errore');
    errore.setAttribute('role', 'alert');
    errore.hidden = true;
    carica.append(input, icone.content, el('span', 'carica-titolo', 'Stability report '), nomeFile, errore);
    carica.querySelector('.carica-titolo').appendChild(el('small', '', '(SRT-report-….jsonl)'));
    const esito = el('div');
    esito.id = 'stat-esito';
    contenitore.append(carica, esito);

    function pulisci() {
      esito.replaceChildren();
      carica.classList.remove('pronto', 'sbagliato');
      nomeFile.textContent = 'Drop the file here or click to choose it';
      errore.hidden = true;
      input.value = '';
    }

    async function apri(file) {
      if (!file) return;
      pulisci();
      nomeFile.textContent = file.name;
      let rep, analisi;
      try {
        rep = SC.report.leggi(await file.text());
        analisi = SC.report.analizza(rep);
      } catch (e) {
        carica.classList.add('sbagliato');
        errore.textContent = e.message === 'not-a-report' ? 'This file is not an SRT Check report.' : 'The report could not be read: ' + e.message;
        errore.hidden = false;
        return;
      }
      carica.classList.add('pronto');
      mostra(rep, analisi);
    }

    function numero(valore, etichetta, nota) {
      const t = el('div', 'totale');
      t.append(el('b', '', valore), el('span', '', etichetta));
      if (nota) t.appendChild(el('small', '', nota));
      return t;
    }

    function mostra(rep, a) {
      const m = a.misure, s = rep.intestazione.stream || {};
      const g = GIUDIZI[a.giudizio];
      const banner = el('div', 'banner ' + g.classe, g.titolo);
      const nuovo = el('button', 'bottone', 'Clear');
      nuovo.type = 'button';
      nuovo.addEventListener('click', pulisci);
      const riga = el('div', 'riga-esito');
      riga.append(banner, nuovo);
      esito.appendChild(riga);

      const inizio = SC.report.leggiOra(rep.intestazione.inizio);
      const dati = [
        `${s.host || '?'}:${s.porta || '?'}`, s.modalita || 'caller',
        s.latenzaMs ? `latency ${s.latenzaMs} ms` : 'default latency', s.cifrato ? 'encrypted' : 'not encrypted',
        `${Math.round(m.durataS / 60 * 10) / 10} min test` + (inizio ? ` started ${new Date(inizio).toLocaleString('en-GB')}` : ''),
        rep.intestazione.sistema === 'windows' ? 'Windows' : 'Mac',
      ];
      esito.appendChild(el('p', 'nota contesto', dati.join(' · ')));
      if (rep.fine && rep.fine.motivo === 'stopped') esito.appendChild(el('p', 'nota', 'The test was stopped before the planned time: the results cover only the part that ran.'));
      if (!rep.fine) esito.appendChild(el('p', 'nota', 'The report has no end line (the tool was closed abruptly): the results cover only what was saved.'));

      if (a.giudizio !== 'not-working') {
        const totali = el('div', 'totali');
        totali.append(
          numero(`${Math.round(m.collegatoS)} / ${Math.round(m.durataS)} s`, 'Connected'),
          numero(String(m.cadute.length), 'Interruptions'),
          numero(`${m.bitrate.medio} Mb/s`, 'Bitrate', `min ${m.bitrate.min}, max ${m.bitrate.max}`),
          numero(m.rtt.mediana === null ? '—' : `${m.rtt.mediana} ms`, 'Round-trip time', `peak ${m.rtt.p95} ms`),
          numero(`${m.perditaPct}%`, 'Network loss', `${m.recuperati} packets recovered`),
          numero(String(m.persiDefinitivi), 'Packets lost for good'),
          numero(m.latenzaUsataMs === null ? '—' : `${m.latenzaUsataMs} ms`, 'Latency used', a.latenzaConsigliataMs ? `recommended ≥\u00a0${a.latenzaConsigliataMs}\u00a0ms` : ''),
        );
        esito.appendChild(totali);
      }

      const spiegazioni = el('section', 'scheda');
      spiegazioni.appendChild(el('h2', '', 'What this means'));
      for (const f of a.frasi) {
        const box = el('div', 'frase ' + f.livello);
        box.append(el('b', '', f.titolo), el('p', '', f.testo));
        if (f.azione) { const p = el('p', 'azione'); p.append(el('span', '', 'What to do: '), f.azione); box.appendChild(p); }
        spiegazioni.appendChild(box);
      }
      esito.appendChild(spiegazioni);

      if (a.serie.length) {
        const serie = a.serie, segni = m.cadute.map((c) => c.ora);
        // il grafico si disegna alla larghezza vera del riquadro: così le scritte restano leggibili anche sul telefono
        const larghezza = Math.max(280, Math.min(1100, esito.clientWidth - 42));
        const limiti = { inizio: serie[0].ora, fine: serie[serie.length - 1].ora, larghezza, altezza: larghezza < 500 ? 170 : 190 };
        const grafico = (titolo, opzioni, legenda) => {
          const box = el('section', 'scheda');
          const h2 = el('h2', '', titolo);
          if (opzioni.unita !== 'packets') h2.appendChild(el('span', 'unita', opzioni.unita));
          box.appendChild(h2);
          if (legenda) { const p = el('p', 'legenda'); p.append(...legenda.map(([classe, nome]) => el('span', classe, nome))); box.appendChild(p); }
          const div = el('div', 'contenitore-grafico');
          div.innerHTML = SC.grafici.svg({ ...limiti, segni, ...opzioni }); // SVG generato da grafici.js: testi già protetti
          box.appendChild(div);
          return box;
        };
        const latenza = serie.find((p) => p.latenzaMs) ? serie.find((p) => p.latenzaMs).latenzaMs : null;
        esito.append(
          grafico('Bitrate', { serie: [{ nome: 'Bitrate', punti: serie.map((p) => [p.ora, p.mbit]), classe: 'bitrate' }], unita: 'Mb/s' }),
          grafico('Round-trip time', { serie: [{ nome: 'RTT', punti: serie.filter((p) => p.rtt !== null).map((p) => [p.ora, p.rtt]), classe: 'rtt' }], unita: 'ms' }),
          grafico('Lost packets per second', {
            barre: true, unita: 'packets',
            serie: [{ nome: 'Recovered', punti: serie.map((p) => [p.ora, p.recuperati]), classe: 'recuperati' }, { nome: 'Lost for good', punti: serie.map((p) => [p.ora, p.scartati]), classe: 'scartati' }],
          }, [['recuperati', 'Recovered'], ['scartati', 'Lost for good']]),
          grafico('Receive buffer', {
            serie: [{ nome: 'Buffer', punti: serie.filter((p) => typeof p.bufMs === 'number').map((p) => [p.ora, p.bufMs]), classe: 'buffer' }], unita: 'ms',
            linee: latenza ? [{ valore: latenza, etichetta: `Latency ${latenza} ms` }] : [],
          }),
        );
        if (segni.length) esito.appendChild(el('p', 'nota', 'Red dashed lines mark the interruptions.'));
      }
    }

    input.addEventListener('change', () => apri(input.files[0]));
    carica.addEventListener('dragover', (e) => { e.preventDefault(); carica.classList.add('sopra'); });
    carica.addEventListener('dragleave', () => carica.classList.remove('sopra'));
    carica.addEventListener('drop', (e) => {
      e.preventDefault();
      carica.classList.remove('sopra');
      apri(e.dataTransfer.files[0]);
    });
  }

  SC.statistiche = { avvia };
})(window.SC = window.SC || {});
