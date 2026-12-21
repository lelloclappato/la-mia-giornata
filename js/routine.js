// LA ROUTINE: l'unica cosa della scheda Oggi che appartiene alla dashboard (non a un'altra app).
// Si salva in questo browser sotto "giornata-v1". Nel prossimo passo nasce la sezione Routine
// per modificarla; per ora ci sono due voci predefinite.
//
// { versione: 1,
//   routine: [{ id, nome, dettaglio, ora }],
//   fatte:   { "AAAA-MM-GG": [id, …] } }
import { chiaveGiorno } from './modello.js';

export const CHIAVE = 'giornata-v1';

function predefiniti() {
  return {
    versione: 1,
    routine: [
      { id: 'mattina', nome: 'Mattina', dettaglio: 'Viso, denti, integratori', ora: '' },
      { id: 'sera', nome: 'Sera', dettaglio: 'Viso, denti, prepara lo zaino', ora: '23:00' }
    ],
    fatte: {}
  };
}

export function carica(deposito = localStorage) {
  try {
    const d = JSON.parse(deposito.getItem(CHIAVE) || 'null');
    if (d && Array.isArray(d.routine) && d.fatte && typeof d.fatte === 'object') return d;
  } catch (e) {}
  return predefiniti();
}

export function salva(d, deposito = localStorage) {
  try { deposito.setItem(CHIAVE, JSON.stringify(d)); return true; } catch (e) { return false; }
}

export function delGiorno(d, giorno) {
  const fatte = new Set(d.fatte[chiaveGiorno(giorno)] || []);
  return d.routine.map(r => ({ ...r, fatta: fatte.has(r.id) }));
}

export function cambia(d, giorno, id) {
  const k = chiaveGiorno(giorno);
  const fatte = new Set(d.fatte[k] || []);
  if (fatte.has(id)) fatte.delete(id); else fatte.add(id);
  d.fatte[k] = [...fatte];
  if (!d.fatte[k].length) delete d.fatte[k];
  return fatte.has(id);
}

export function quotaDelGiorno(d, giorno) {
  if (!d.routine.length) return null;
  const fatte = new Set(d.fatte[chiaveGiorno(giorno)] || []);
  return d.routine.filter(r => fatte.has(r.id)).length / d.routine.length;
}
