// L'ARCHIVIO: i dati che appartengono alla dashboard (routine, studio, spesa, pasti, quaderno, visioni).
// Si salvano in questo browser sotto "giornata-v1" e, se sei collegato a Google, si sincronizzano
// come le altre app: file giornata.json nella stessa cartella nascosta di Drive.
//
// { versione: 2,
//   routine:   [{ id, nome, ora, giorni: [0..6], passi: [{ id, nome }], ordine }],
//   fatte:     { "AAAA-MM-GG": ["routine/passo", …] },
//   studio:    { lavoro, pausa, lunga, ogni, obiettivo, avvioAutomatico, suono, notifiche, sottofondo },   (minuti)
//   materie:   [{ id, nome, colore }],
//   compiti:   [{ id, testo, materiaId, scadenza, stima, fatto: "AAAA-MM-GG" | null, creato }],
//   sessioni:  [{ id, giorno, inizio, fine, minuti, materiaId, compitoId, tipo: 'pomodoro' | 'libera' | 'mano', intera, nota }],
//   esami:     [{ id, nome, data, materiaId }],
//   carte:     [{ id, materiaId, fronte, retro, livello, prossima: "AAAA-MM-GG", ripassi }],
//   pensieri:  [{ id, testo, creato }],
//   spesa:     [{ id, testo, preso, creato }],
//   abituali:  { "latte": { testo, volte } },
//   pasti:     { "AAAA-MM-GG": { colazione, pranzo, cena, spuntino } },
//   note:      [{ id, titolo, testo, fissata, creata, modificata }],
//   visioni:   [{ id, titolo, link, tipo: 'anime' | 'serie' | 'film' | 'altro', stato: 'guardo' | 'vedere' | 'finito',
//                 stagione, episodio, episodi (0 = non indicato), aggiornato }] }
import { modoEsempio } from './nucleo.js';
import { creaSincro } from './sincro/sincro.js';
import { accesso, GOOGLE_CLIENT_ID } from './fonti.js';
import { archivioEsempio } from './esempio.js';
import { completa } from './formato.js';

export const CHIAVE = 'giornata-v1';
const SCHEMA = {
  raccolte: [
    ...['routine', 'materie', 'compiti', 'sessioni', 'esami', 'carte', 'pensieri', 'spesa', 'note', 'visioni'].map(percorso => ({ percorso, chiave: x => x.id })),
    ...['fatte', 'abituali', 'pasti'].map(percorso => ({ percorso, mappa: true }))
  ],
  singoli: ['studio']
};

let testo = null;
function leggi() {
  try { testo = localStorage.getItem(CHIAVE); return completa(JSON.parse(testo || 'null')); } catch (e) { return completa(null); }
}
export let dati = modoEsempio ? completa(archivioEsempio()) : leggi();

// Rilegge se un'altra finestra della dashboard ha salvato. true = è cambiato qualcosa.
export function riallinea() {
  if (modoEsempio || localStorage.getItem(CHIAVE) === testo) return false;
  dati = leggi();
  return true;
}
function scrivi() {
  if (modoEsempio) return;
  testo = JSON.stringify(dati);
  localStorage.setItem(CHIAVE, testo);
}

export const sincro = modoEsempio ? null : creaSincro({
  prefisso: 'giornata', nomeFile: 'giornata.json', schema: SCHEMA, clientId: GOOGLE_CLIENT_ID, accesso, attesa: 3000,
  leggiDati: () => dati,
  scriviDati: nuovi => { dati = completa(nuovi); scrivi(); }
});

// Cambia i dati e li salva. false = memoria del browser piena.
export function modifica(fn) {
  riallinea();
  if (sincro) sincro.dopoSalvataggio();
  fn(dati);
  try { scrivi(); } catch (e) { return false; }
  if (sincro) sincro.dopoSalvataggio();
  return true;
}
