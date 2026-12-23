// LA ROUTINE: cosa è previsto in un giorno e cosa è fatto. Funzioni pure sull'archivio (vedi archivio.js).
import { chiaveGiorno } from './modello.js';

export const chiavePasso = (r, p) => `${r.id}/${p.id}`;

export function delGiorno(d, giorno) {
  const fatte = new Set(d.fatte[chiaveGiorno(giorno)] || []);
  return d.routine.filter(r => r.passi.length && r.giorni.includes(giorno.getDay())).map(r => {
    const passi = r.passi.map(p => ({ ...p, fatta: fatte.has(chiavePasso(r, p)) }));
    const n = passi.filter(p => p.fatta).length;
    return { ...r, passi, fatti: n, fatta: n === passi.length };
  });
}
// Spunta (o toglie) un passo, oppure tutta la routine se passoId manca.
export function segna(d, giorno, routineId, passoId, fatta) {
  const r = d.routine.find(x => x.id === routineId);
  if (!r) return;
  const k = chiaveGiorno(giorno), fatte = new Set(d.fatte[k] || []);
  for (const p of r.passi) if (!passoId || p.id === passoId) { if (fatta) fatte.add(chiavePasso(r, p)); else fatte.delete(chiavePasso(r, p)); }
  if (fatte.size) d.fatte[k] = [...fatte]; else delete d.fatte[k];
}
export function quotaDelGiorno(d, giorno) {
  const passi = delGiorno(d, giorno).flatMap(r => r.passi);
  return passi.length ? passi.filter(p => p.fatta).length / passi.length : null;
}
// Giorni di fila con la routine completa (oggi conta solo se è già fatta)
export function serie(d, r, oggi) {
  let n = 0;
  for (let i = 0; i < 400; i++) {
    const g = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - i);
    if (!r.giorni.includes(g.getDay())) continue;
    const fatte = new Set(d.fatte[chiaveGiorno(g)] || []);
    if (r.passi.length && r.passi.every(p => fatte.has(chiavePasso(r, p)))) n++;
    else if (i > 0) break;
  }
  return n;
}
