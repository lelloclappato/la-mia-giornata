// IL FORMATO dell'archivio della dashboard: valori di partenza, e conversione dei dati salvati prima.
export const TUTTI_I_GIORNI = [0, 1, 2, 3, 4, 5, 6];
export const STUDIO_BASE = { lavoro: 25, pausa: 5, lunga: 15, ogni: 4, obiettivo: 120, avvioAutomatico: true, suono: true, notifiche: false, sottofondo: '' };

// Gli id dei passi dipendono dal nome: così telefono e computer, convertendo gli stessi dati, ottengono gli stessi id.
export const passiDa = testi => {
  const visti = new Set();
  return testi.map(t => t.trim()).filter(Boolean).map(nome => {
    const base = nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'passo';
    let id = base;
    for (let i = 2; visti.has(id); i++) id = `${base}-${i}`;
    visti.add(id);
    return { id, nome };
  });
};
const routineBase = () => [
  { id: 'mattina', nome: 'Mattina', ora: '', giorni: TUTTI_I_GIORNI, passi: passiDa(['Viso', 'Denti', 'Integratori']), ordine: 0 },
  { id: 'sera', nome: 'Sera', ora: '23:00', giorni: TUTTI_I_GIORNI, passi: passiDa(['Viso', 'Denti', 'Prepara lo zaino']), ordine: 1 }
];

const elenco = x => (Array.isArray(x) ? x.filter(v => v && typeof v === 'object' && v.id) : []);
const mappa = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});

export function completa(d) {
  d = d && typeof d === 'object' ? d : {};
  let routine = Array.isArray(d.routine) ? elenco(d.routine) : routineBase();
  let fatte = mappa(d.fatte);
  if (d.versione === 1) {
    // versione 1: una routine era una voce sola con i passi scritti nel dettaglio
    routine = routine.map((r, i) => ({ id: r.id, nome: r.nome, ora: r.ora || '', giorni: TUTTI_I_GIORNI, passi: passiDa(String(r.dettaglio || r.nome).split(',').map(t => t.trim()).map(t => t.charAt(0).toUpperCase() + t.slice(1))), ordine: i }));
    fatte = Object.fromEntries(Object.entries(fatte).map(([k, ids]) => [k, ids.flatMap(id => ((routine.find(r => r.id === id) || {}).passi || []).map(p => `${id}/${p.id}`))]));
  }
  return {
    versione: 2,
    routine: routine.map((r, i) => ({ ...r, passi: elenco(r.passi), giorni: Array.isArray(r.giorni) ? r.giorni : TUTTI_I_GIORNI, ordine: Number.isFinite(r.ordine) ? r.ordine : i })).sort((a, b) => a.ordine - b.ordine),
    fatte,
    studio: { ...STUDIO_BASE, ...mappa(d.studio) },
    materie: elenco(d.materie), compiti: elenco(d.compiti), sessioni: elenco(d.sessioni), esami: elenco(d.esami),
    carte: elenco(d.carte), pensieri: elenco(d.pensieri), spesa: elenco(d.spesa), note: elenco(d.note), visioni: elenco(d.visioni),
    abituali: mappa(d.abituali), pasti: mappa(d.pasti)
  };
}
