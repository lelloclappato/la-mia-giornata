// IL MODELLO DELLA GIORNATA: dai dati delle app a quello che la scheda Oggi mostra.
// Funzioni pure (niente pagina, niente salvataggi): si provano in tests/modello.test.mjs.
// Le regole copiano quelle delle app: se un'app cambia un calcolo, va cambiato anche qui.

export const chiaveGiorno = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const piuGiorni = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const numero = (n, cifre = 2) => Number(n || 0).toLocaleString('it-IT', { maximumFractionDigits: cifre });
export const euro = n => Number(n || 0).toLocaleString('it-IT', { minimumFractionDigits: 0, maximumFractionDigits: 0, useGrouping: 'always' }) + ' €';
export const euroCent = n => Number(n || 0).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €';

/* ---------- Le mie abitudini ---------- */
// (da js/calcoli.js dell'app) obiettivo base: 1 per le spunte, target per le quantità
const obiettivo = h => (h.type === 'check' ? 1 : Number(h.target) || 1);
const valore = (d, id, k) => Number((d.logs[k] && d.logs[k][id]) || 0);
export const abitudineFatta = (d, h, k) => valore(d, h.id, k) >= obiettivo(h) - 1e-9;
const fatta = abitudineFatta;
const prevista = (h, giorno) => Array.isArray(h.days) && h.days.includes(giorno.getDay()) && chiaveGiorno(giorno) >= (h.created || '0000');

function serie(d, h, oggi) {
  // giorni previsti fatti di fila, contando oggi solo se è già fatta
  let n = 0;
  let g = fatta(d, h, chiaveGiorno(oggi)) ? oggi : piuGiorni(oggi, -1);
  for (let i = 0; i < 800; i++, g = piuGiorni(g, -1)) {
    if (chiaveGiorno(g) < (h.created || '0000')) break;
    if (!prevista(h, g)) continue;
    if (fatta(d, h, chiaveGiorno(g))) n++; else break;
  }
  return n;
}

// Quantità da recuperare oggi (h.recupero: 'giorno' o 'accumula'), al massimo quanto l'obiettivo normale
export function recupero(d, h, giorno) {
  if (h.type !== 'qty' || !['giorno', 'accumula'].includes(h.recupero)) return 0;
  const k = chiaveGiorno(giorno), target = Number(h.target) || 0;
  const da = h.recuperoDal && h.recuperoDal > h.created ? h.recuperoDal : h.created;
  if (!da || !prevista(h, giorno)) return 0;
  const [a, m, g] = da.split('-').map(Number);
  let debito = 0;
  for (let x = new Date(a, m - 1, g); chiaveGiorno(x) < k; x = piuGiorni(x, 1)) {
    if (!prevista(h, x)) continue;
    const v = valore(d, h.id, chiaveGiorno(x)), manca = Math.max(0, target - v);
    const pagato = Math.min(Math.max(0, v - target), Math.min(debito, target));
    debito = Math.round((h.recupero === 'giorno' ? manca : debito - pagato + manca) * 100) / 100;
  }
  return Math.min(debito, target);
}

export function abitudiniDelGiorno(d, oggi) {
  if (!d) return null;
  const k = chiaveGiorno(oggi);
  const voci = d.habits.filter(h => h && prevista(h, oggi)).map(h => {
    const v = valore(d, h.id, k);
    const ob = obiettivo(h);
    const quantita = h.type === 'qty';
    const totale = ob + recupero(d, h, oggi);
    const s = serie(d, h, oggi);
    return {
      id: h.id,
      nome: h.name,
      fatta: fatta(d, h, k),
      quantita,
      valore: v, obiettivo: ob, passo: Number(h.step) || 1,
      quota: quantita ? Math.min(v / totale, 1) : null,
      dettaglio: quantita ? `${numero(v)} di ${numero(totale)} ${h.unit || ''}`.trim() : s >= 2 ? `${s} giorni di fila` : '',
      ora: h.notifica && h.notifica.ora ? h.notifica.ora : ''
    };
  });
  // prima quelle con un'ora, in ordine di ora; poi le altre nell'ordine dell'app
  voci.sort((a, b) => (a.ora || '99') < (b.ora || '99') ? -1 : (a.ora || '99') > (b.ora || '99') ? 1 : 0);
  return voci;
}

// Quota fatta di ogni giorno della settimana (null per i giorni senza abitudini previste o futuri)
export function settimanaAbitudini(d, lunedi, oggi) {
  return Array.from({ length: 7 }, (_, i) => {
    const g = piuGiorni(lunedi, i);
    if (!d || chiaveGiorno(g) > chiaveGiorno(oggi)) return null;
    const prev = d.habits.filter(h => h && prevista(h, g));
    if (!prev.length) return null;
    return prev.filter(h => fatta(d, h, chiaveGiorno(g))).length / prev.length;
  });
}

/* ---------- Hexis (allenamento) ---------- */
// (da js/calcoli.js di Hexis)
const voceChiusa = v => !!v.saltato || (v.serie.length > 0 && v.serie.every(s => s.fatta));
function descriviVoce(voce) {
  const s = voce.serie[0];
  if (!s) return '';
  const rip = s.ripMin === null || s.ripMin === undefined ? '' : s.ripMax > s.ripMin ? `${s.ripMin}-${s.ripMax}` : `${s.ripMin}`;
  const parti = [rip ? `${voce.serie.length} × ${rip}` : `${voce.serie.length} serie`];
  const kg = s.kgTarget ?? s.kg;
  if (kg !== null && kg !== undefined) parti.push(`${String(kg).replace('.', ',')} kg`);
  return parti.join(' · ');
}

const perGiorno = (programma, settimana) => {
  const m = new Map();
  for (const v of programma) if (v.settimana === settimana) {
    if (!m.has(v.giorno)) m.set(v.giorno, { giorno: v.giorno, nome: v.nomeGiorno || `Giorno ${v.giorno}`, voci: [] });
    m.get(v.giorno).voci.push(v);
  }
  return [...m.values()].sort((a, b) => a.giorno - b.giorno).map(g => ({ ...g, voci: g.voci.sort((a, b) => a.ordine - b.ordine), completo: g.voci.every(voceChiusa) }));
};
const primaDi = (a, b) => a.settimana - b.settimana || a.giorno - b.giorno || a.ordine - b.ordine;

// La settimana aperta: la prima con un giorno non finito, altrimenti l'ultima. Con tutti i suoi giorni.
// quale = una settimana precisa da mostrare al suo posto.
export function settimanaAllenamento(d, quale = null) {
  if (!d || !d.programma.length) return null;
  const programma = d.programma.filter(v => v && Array.isArray(v.serie));
  const settimane = [...new Set(programma.map(v => v.settimana))].sort((a, b) => a - b);
  if (!settimane.length) return null;
  const aperta = settimane.includes(quale) ? quale : settimane.find(s => perGiorno(programma, s).some(g => !g.completo)) ?? settimane[settimane.length - 1];
  return { settimana: aperta, settimane, giorni: perGiorno(programma, aperta) };
}

// Il giorno di oggi: quello iniziato oggi (anche se finito: così resta lì fino a domani), altrimenti il primo non finito.
// fissato = { settimana, giorno } sceglie un giorno preciso.
export function allenamentoDiOggi(d, oggi = new Date(), fissato = null) {
  const sett = settimanaAllenamento(d);
  if (!sett) return null;
  const programma = d.programma.filter(v => v && Array.isArray(v.serie));
  const diOggi = fissato || (d.sessioni || []).filter(x => x && chiaveGiorno(new Date(x.inizio)) === chiaveGiorno(oggi)).sort((a, b) => b.inizio - a.inizio)[0];
  let settimana = sett.settimana, g = null;
  if (diOggi && (g = perGiorno(programma, diOggi.settimana).find(x => x.giorno === diOggi.giorno))) settimana = diOggi.settimana;
  else g = sett.giorni.find(x => !x.completo) || sett.giorni[sett.giorni.length - 1];
  const nomi = new Map(d.esercizi.map(e => [e.id, e]));
  const voci = g.voci.map(v => {
    const e = nomi.get(v.esercizioId) || {};
    // l'ultima volta che l'hai fatto, per confrontare le ripetizioni
    const prima = programma.filter(x => x.esercizioId === v.esercizioId && primaDi(x, v) < 0 && x.serie.some(s => s.fatta && (s.rip ?? null) !== null)).sort(primaDi).pop() || null;
    return {
      id: v.id, nome: e.nome || 'Esercizio', regolazione: e.regolazione || '', dettaglio: descriviVoce(v),
      fatta: voceChiusa(v), saltato: !!v.saltato, serie: v.serie, notaCoach: v.notaCoach || '', nota: v.notaAtleta || '',
      prima: prima ? prima.serie.map(s => (s.fatta ? { kg: s.kg, rip: s.rip } : null)) : []
    };
  });
  const sessione = (d.sessioni || []).find(x => x.settimana === settimana && x.giorno === g.giorno) || null;
  return { settimana, giorno: g.giorno, nomeGiorno: g.nome, voci, sessione, completo: voci.every(v => v.fatta) };
}

/* ---------- Le mie finanze ---------- */
const NEUTRE = { uscita: ['giroconti', 'investimenti'], entrata: ['giroconti', 'vendita titoli'] };
// oggi = un giorno qualunque del mese da mostrare; quante = categorie da elencare prima di "Altro"
export function soldiDelMese(d, oggi, quante = 3) {
  if (!d) return null;
  const mese = chiaveGiorno(oggi).slice(0, 7);
  const cats = { uscita: d.expenseCategories || [], entrata: d.incomeCategories || [] };
  const neutra = (tipo, nome) => {
    const c = cats[tipo].find(x => x.name === nome);
    if (c && typeof c.neutral === 'boolean') return c.neutral;
    return NEUTRE[tipo].includes(String(nome || '').toLowerCase().trim());
  };
  let entrate = 0, uscite = 0;
  const perCat = new Map();
  for (const t of d.transactions) {
    if (!t || String(t.date || '').slice(0, 7) !== mese) continue;
    const tipo = t.type === 'entrata' ? 'entrata' : 'uscita';
    if (neutra(tipo, t.category)) continue;
    const a = Number(t.amount) || 0;
    if (tipo === 'entrata') entrate += a;
    else { uscite += a; perCat.set(t.category || 'Altro', (perCat.get(t.category || 'Altro') || 0) + a); }
  }
  const colore = nome => (cats.uscita.find(c => c.name === nome) || {}).color || null;
  const ordinate = [...perCat.entries()].sort((a, b) => b[1] - a[1]);
  const prime = ordinate.slice(0, quante).map(([nome, tot]) => ({ nome, tot, colore: colore(nome) }));
  const resto = ordinate.slice(quante).reduce((s, [, t]) => s + t, 0);
  if (resto > 0) prime.push({ nome: 'Altro', tot: resto, colore: null, altro: true });
  const fra14 = chiaveGiorno(piuGiorni(oggi, 14)), oggiK = chiaveGiorno(oggi);
  const scadenze = (d.upcoming || [])
    .filter(u => u && u.date >= oggiK && u.date <= fra14)
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .slice(0, 3)
    .map(u => ({ nome: u.label, importo: Number(u.amount) || 0, giorno: Number(u.date.slice(8, 10)), oggi: u.date === oggiK }));
  const nomeMese = oggi.toLocaleDateString('it-IT', { month: 'long' });
  return { nomeMese, entrate, uscite, rimasti: entrate - uscite, categorie: prime, scadenze };
}

/* ---------- I miei libri ---------- */
export function libroInLettura(d, oggi) {
  if (!d) return null;
  const leggendo = d.libri.filter(l => l && l.stato === 'leggendo');
  if (!leggendo.length) return { nessuno: true };
  // il libro letto più di recente (ultima lettura registrata), altrimenti l'ultimo iniziato
  const ultima = new Map();
  for (const s of d.letture || []) if (s && s.giorno > (ultima.get(s.libroId) || '')) ultima.set(s.libroId, s.giorno);
  leggendo.sort((a, b) => ((ultima.get(b.id) || b.iniziato || '') > (ultima.get(a.id) || a.iniziato || '') ? 1 : -1));
  const l = leggendo[0];
  const settimanaFa = chiaveGiorno(piuGiorni(oggi, -7));
  const parole = (d.parole || []).filter(p => p && p.libroId === l.id && (p.data || '') > settimanaFa).length;
  const capitoli = Array.isArray(l.capitoli) ? l.capitoli.length : 0;
  return {
    id: l.id, titolo: l.titolo || 'Senza titolo', autore: l.autore || '', copertina: l.copertina || null,
    pagina: Number(l.pagina) || 0, pagine: Number(l.pagine) || 0,
    quota: l.pagine ? Math.min((Number(l.pagina) || 0) / l.pagine, 1) : 0,
    capitoli, parole, altri: leggendo.length - 1
  };
}
