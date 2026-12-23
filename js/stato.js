// LO STATO: i dati che le sezioni mostrano, e le due strade per cambiarli (quelli delle app e quelli della dashboard).
// Dopo ogni cambiamento si ricalcola il modello di oggi e si avvisano le sezioni.
import { modoEsempio, avviso } from './nucleo.js';
import * as M from './modello.js';
import * as F from './fonti.js';
import * as A from './archivio.js';
import * as Routine from './routine.js';
import * as Studio from './studio.js';
import * as Cal from './calendario.js';
import { esempio, eventiEsempio } from './esempio.js';

export const S = {
  oggi: new Date(),
  fonti: modoEsempio ? esempio(new Date()) : F.locali(),
  eventi: modoEsempio ? { aggiornato: Date.now(), eventi: eventiEsempio(new Date()) } : Cal.copia(),
  modello: {}
};

export function ricalcola() {
  const oggi = S.oggi;
  S.modello = {
    abitudini: M.abitudiniDelGiorno(S.fonti.abitudini, oggi),
    allenamento: M.allenamentoDiOggi(S.fonti.hexis, oggi, allenamentoFissato()),
    routine: Routine.delGiorno(A.dati, oggi),
    impegni: Cal.delGiorno(S.eventi.eventi, oggi).filter(e => !e.tutto).map(e => ({ ...e, fatta: e.fine < Date.now() })),
    prossimi: Cal.prossimi(S.eventi.eventi, new Date()),
    compiti: Studio.compitiAperti(A.dati, oggi),
    studio: Studio.riepilogo(A.dati, oggi),
    soldi: M.soldiDelMese(S.fonti.finanze, oggi),
    libro: M.libroInLettura(S.fonti.libri, oggi)
  };
}

/* ---------- Chi va avvisato ---------- */
const ascoltatori = new Set();
export const quandoCambia = fn => ascoltatori.add(fn);
// da = la sezione che ha appena cambiato qualcosa e si è già aggiornata da sola (con la sua animazione)
export function cambiato(da = null) {
  ricalcola();
  for (const f of ascoltatori) f(da);
}

/* ---------- Cambiare i dati ---------- */
export function modificaApp(id, fn, da = null) {
  try {
    if (modoEsempio) { if (!S.fonti[id]) throw new Error('Nessun dato.'); fn(S.fonti[id]); }
    else S.fonti[id] = F.modifica(id, fn);
  } catch (e) { avviso(e.message); return false; }
  cambiato(da);
  return true;
}
export function modificaArchivio(fn, da = null) {
  const ok = A.modifica(fn);
  if (!ok) avviso('Non riesco a salvare: la memoria del browser è piena.');
  cambiato(da);
  return ok;
}

/* ---------- Il giorno di allenamento toccato oggi ---------- */
// Finito un giorno, la scheda deve restare lì fino a domani e non passare subito al giorno dopo.
const CHIAVE_ALL = 'giornata-allenamento';
let fissatoEsempio = null;
export function fissaAllenamento(settimana, giorno) {
  const v = { quando: M.chiaveGiorno(S.oggi), settimana, giorno };
  if (modoEsempio) fissatoEsempio = v; else try { localStorage.setItem(CHIAVE_ALL, JSON.stringify(v)); } catch (e) {}
}
function allenamentoFissato() {
  if (modoEsempio) return fissatoEsempio;
  try { const v = JSON.parse(localStorage.getItem(CHIAVE_ALL) || 'null'); return v && v.quando === M.chiaveGiorno(S.oggi) ? v : null; } catch (e) { return null; }
}
