# La mia giornata

La dashboard personale: abitudini, allenamento, routine, soldi e libri in un posto solo.
Online su https://lelloclappato.github.io/la-mia-giornata/

## Da dove prende i dati

Solo lettura, dalle altre app (tutte su lelloclappato.github.io):

| Scheda | App | Nel browser | Su Google Drive |
| --- | --- | --- | --- |
| Abitudini | Le mie abitudini | `abitudini-app-v1` | `abitudini.json` |
| Allenamento | Hexis | `rvg-coaching-v1` | `rvg-coaching.json` |
| Soldi | Le mie finanze | `finanze-personali-data` | `finanze.json` |
| In lettura | I miei libri | `libri-app-v1` | `libri.json` |

Prima legge il browser (stesso sito = stesso localStorage), poi, se sei collegato a Google in una qualunque
delle app, unisce la copia su Drive con le stesse regole delle app (`js/sincro/`, copiata identica dalle app).
La routine è l'unica cosa che appartiene alla dashboard: si salva in `giornata-v1`.

Se un'app cambia il formato dei dati o lo schema della sincronizzazione, vanno aggiornati `js/fonti.js`
(schemi) e `js/modello.js` (calcoli).

## File

- `index.html`, `css/stile.css`: pagina e due stili (morbido e vetro), chiaro e scuro
- `js/app.js`: disegno della pagina e movimenti (Anime.js 5.0.1 in `vendor/`)
- `js/fonti.js`: lettura dei dati delle app
- `js/modello.js`: dai dati a quello che si vede oggi
- `js/routine.js`: la routine
- `js/esempio.js`: dati di esempio (apri la pagina con `?esempio`)

## Prove

    node tests/modello.test.mjs

Parametri utili nell'indirizzo: `?esempio`, `?stile=vetro`, `?tema=scuro`, `?statico` (senza animazioni).
