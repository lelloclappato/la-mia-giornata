// LO STUDIO: conti sulle sessioni, sui compiti e sulle carte da ripassare. Funzioni pure.
import { chiaveGiorno } from './modello.js';

export const COLORI = ['#4f9a94', '#d08a4a', '#6c7fb8', '#c0708a', '#5b8c6e', '#9a7bb8', '#b8963e', '#7a8794'];
const giornoMeno = (oggi, n) => new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - n);
const somma = l => l.reduce((t, s) => t + (s.minuti || 0), 0);

// minuti per giorno: Map "AAAA-MM-GG" → minuti
export function minutiPerGiorno(sessioni) {
  const m = new Map();
  for (const s of sessioni) m.set(s.giorno, (m.get(s.giorno) || 0) + (s.minuti || 0));
  return m;
}
export function riepilogo(d, oggi) {
  const k = chiaveGiorno(oggi), diOggi = d.sessioni.filter(s => s.giorno === k), minuti = minutiPerGiorno(d.sessioni);
  const da7 = chiaveGiorno(giornoMeno(oggi, 6)), settimana = d.sessioni.filter(s => s.giorno >= da7 && s.giorno <= k);
  let serie = 0;
  for (let i = 0; i < 800; i++) {
    if (minuti.get(chiaveGiorno(giornoMeno(oggi, i))) > 0) serie++;
    else if (i > 0) break; // oggi può essere ancora vuoto
  }
  return {
    oggi: somma(diOggi), pomodori: diOggi.filter(s => s.tipo === 'pomodoro' && s.intera).length,
    settimana: somma(settimana), serie,
    ultimi7: Array.from({ length: 7 }, (_, i) => { const g = giornoMeno(oggi, 6 - i); return { giorno: g, minuti: minuti.get(chiaveGiorno(g)) || 0 }; }),
    perMateria: perMateria(d, settimana)
  };
}
function perMateria(d, sessioni) {
  const m = new Map();
  for (const s of sessioni) m.set(s.materiaId || '', (m.get(s.materiaId || '') || 0) + (s.minuti || 0));
  return [...m].map(([id, minuti]) => {
    const x = d.materie.find(y => y.id === id);
    return { id, minuti, nome: x ? x.nome : 'Senza materia', colore: x ? x.colore : 'var(--spento)' };
  }).sort((a, b) => b.minuti - a.minuti);
}
// Griglia delle ultime settimane (lunedì in alto): colonne di 7 giorni, livello 0–4 rispetto all'obiettivo del giorno
export function griglia(d, oggi, settimane = 16) {
  const minuti = minutiPerGiorno(d.sessioni), lunedi = giornoMeno(oggi, (oggi.getDay() + 6) % 7);
  return Array.from({ length: settimane }, (_, c) => Array.from({ length: 7 }, (_, r) => {
    const g = new Date(lunedi.getFullYear(), lunedi.getMonth(), lunedi.getDate() - (settimane - 1 - c) * 7 + r);
    if (g > oggi) return null;
    const m = minuti.get(chiaveGiorno(g)) || 0;
    return { giorno: g, minuti: m, livello: m ? Math.min(4, Math.max(1, Math.ceil((m / (d.studio.obiettivo || 120)) * 4))) : 0 };
  }));
}

// Compiti ancora da fare (prima quelli con la scadenza più vicina), poi quelli finiti oggi
export function compitiAperti(d, oggi) {
  const k = chiaveGiorno(oggi);
  const pomodori = id => d.sessioni.filter(s => s.compitoId === id && s.tipo === 'pomodoro' && s.intera).length;
  return d.compiti.filter(c => !c.fatto || c.fatto === k)
    .map(c => ({ ...c, fatta: !!c.fatto, pomodori: pomodori(c.id), inRitardo: !c.fatto && !!c.scadenza && c.scadenza < k, perOggi: !!c.scadenza && c.scadenza <= k }))
    .sort((a, b) => a.fatta - b.fatta || ((a.scadenza || '9') < (b.scadenza || '9') ? -1 : (a.scadenza || '9') > (b.scadenza || '9') ? 1 : (a.creato || 0) - (b.creato || 0)));
}

/* ---------- Carte: ripasso a intervalli crescenti ---------- */
const INTERVALLI = [0, 1, 3, 7, 16, 35, 80]; // giorni prima del prossimo ripasso, per livello
export const daRipassare = (d, oggi, materiaId = '') => {
  const k = chiaveGiorno(oggi);
  return d.carte.filter(c => (!materiaId || c.materiaId === materiaId) && (c.prossima || '') <= k).sort((a, b) => ((a.prossima || '') < (b.prossima || '') ? -1 : 1));
};
export function ripassata(carta, laSapevo, oggi) {
  const livello = laSapevo ? Math.min((carta.livello || 0) + 1, INTERVALLI.length - 1) : 0;
  return { ...carta, livello, ripassi: (carta.ripassi || 0) + 1, prossima: chiaveGiorno(giornoMeno(oggi, -INTERVALLI[livello])) };
}
