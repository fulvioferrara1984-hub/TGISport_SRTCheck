# SRT Check

Portale del team TGI Sport per verificare gli stream SRT: controlla e compone le stringhe `srt://`, distribuisce lo strumento di ricezione per Mac e Windows e spiega i report del test di stabilità.

Si entra con l'account della Piattaforma TGI Sport (ruoli Admin e Ops): all'apertura la pagina passa dalla piattaforma, che le consegna la chiave, e non c'è una password da ricordare. Guida e strumenti sono cifrati (AES-256-GCM, chiave PBKDF2-SHA256) e si aprono solo nel browser. Una copia aperta in locale chiede la chiave a mano. Stringhe, passphrase e report non lasciano mai il computer.

Il browser non può ricevere SRT (viaggia su UDP): la ricezione e le misure avvengono sul PC dell'operatore con FFmpeg e `srt-live-transmit`; il portale prepara la stringa e interpreta i risultati.

La grafica è quella della Piattaforma TGI Sport, come in Playlist Check: menu laterale (sotto i 1024 px diventa un cassetto aperto da ☰), Hanken Grotesk con i titoli in Barlow Condensed, tema **scuro** predefinito e **chiaro** con l'interruttore *Light mode* / *Dark mode* nel menu e nella pagina di accesso. La scelta resta solo in quel browser (`localStorage`, chiave `tgi-tema`, la stessa di Playlist Check, che sta sullo stesso indirizzo github.io: la scelta vale per tutti e due); `app/tema.js` la applica nel `<head>`, prima che la pagina si disegni. I colori sono variabili dei due temi in `app/stile.css`: fuori da quei due blocchi non si scrivono colori (lo controlla `test/stile.test.js`, con il contrasto WCAG).

## Struttura

- `index.html`, `app/` — la pagina (nessuna libreria esterna): moduli, menu e tema (`app.js`, `tema.js`), stile (`stile.css`), carattere Hanken Grotesk (`app/font/`, licenza OFL); in `Logo/` il logo nero (tema chiaro) e bianco (tema scuro).
- `contenuto/` — guida e pacchetti cifrati.
- `app/passaggio.js` — il passaggio dalla piattaforma: copia identica dell'originale, che sta nel repository della piattaforma. Non si modifica qui.
- `test/` — test con `node --test "test/*.test.js"`.
- `.github/workflows/windows.yml` — compila `srt-live-transmit.exe` dal codice ufficiale SRT e prova lo strumento su Windows.

Per ricifrare i contenuti la chiave si copia da *Settings → Tools* della piattaforma nel file locale passato a `--password` (mai nel repository).

`srt-live-transmit` fa parte del progetto [SRT](https://github.com/Haivision/srt) (licenza MPL-2.0).
