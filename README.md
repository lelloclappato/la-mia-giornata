# La mia giornata

La dashboard personale: abitudini, allenamento, studio, routine, spesa e pasti, quaderno, soldi e libri in un posto solo.
Online su https://lelloclappato.github.io/la-mia-giornata/

## I dati delle app

La dashboard legge e modifica i dati delle altre app (tutte su lelloclappato.github.io, quindi con lo stesso localStorage):

| Dove | App | Nel browser | Su Google Drive |
| --- | --- | --- | --- |
| Abitudini, diario del giorno | Le mie abitudini | `abitudini-app-v1` | `abitudini.json` |
| Allenamento | Hexis | `rvg-coaching-v1` | `rvg-coaching.json` |
| Soldi | Le mie finanze | `finanze-personali-data` | `finanze.json` |
| In lettura | I miei libri | `libri-app-v1` | `libri.json` |
| Routine, studio, spesa, pasti, note, cosa guardo | la dashboard | `giornata-v1` | `giornata.json` |

Come si scrive senza perdere niente:

- si rileggono i dati appena prima di cambiarli e si cambia solo quello che serve (`modifica` in `js/fonti.js`);
- si aggiorna il registro della sincronizzazione dell'app, con lo stesso codice delle app (`js/sincro/`, copiato identico);
- le app aperte in un'altra finestra si accorgono della modifica e rileggono (funzione `riallinea` in ogni app);
- se un'app ha su questo dispositivo dati mai uniti con quelli dell'account, qui si legge soltanto finché non la si apre una volta.

Se un'app cambia il formato dei dati, lo schema della sincronizzazione o una regola, vanno aggiornati
`js/fonti.js` (schemi), `js/modello.js` (calcoli) e `js/azioni.js` (modifiche).

## File

- `index.html`, `css/stile.css`: pagina e due stili (morbido e vetro), chiaro e scuro
- `js/app.js`: avvio, schede in alto, stile, aggiornamento dei dati
- `js/viste/`: una sezione per file
- `js/stato.js`: i dati mostrati e le due strade per cambiarli
- `js/nucleo.js`: pezzi comuni (righe con la spunta, avvisi, fogli, movimento con Anime.js 5.0.1 in `vendor/`)
- `js/fonti.js`, `js/modello.js`, `js/azioni.js`: i dati delle app, i calcoli, le modifiche
- `js/archivio.js`, `js/formato.js`: i dati della dashboard e il loro formato
- `js/routine.js`, `js/studio.js`, `js/timer.js`, `js/spesa.js`, `js/visioni.js`: le regole di ogni sezione, senza pagina
- `js/notifiche-abitudini.js`: dice al server delle notifiche cosa hai già spuntato da qui
- `js/esempio.js`: dati di esempio (apri la pagina con `?esempio`)

## Prove

    node tests/modello.test.mjs
    node tests/azioni.test.mjs

Parametri utili nell'indirizzo: `?esempio`, `?stile=vetro`, `?tema=scuro`, `?statico` (senza animazioni).
