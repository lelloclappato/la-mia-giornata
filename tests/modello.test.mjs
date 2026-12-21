// Prove del modello della giornata e degli schemi di sincronizzazione.
// Si lanciano con:  node tests/modello.test.mjs
import assert from 'node:assert/strict';
import * as M from '../js/modello.js';
import * as Routine from '../js/routine.js';
import * as R from '../js/sincro/registro.js';
import { esempio, eventiEsempio } from '../js/esempio.js';
import * as Cal from '../js/calendario.js';
import { APP } from '../js/fonti.js';

let fatti = 0, falliti = 0;
function prova(nome, fn) {
  try { fn(); fatti++; console.log('ok  ', nome); }
  catch (e) { falliti++; console.log('NO  ', nome, '\n     ', e.message); }
}

const oggi = new Date(2026, 11, 21, 20, 0); // lunedì 21 dicembre 2026
const E = esempio(oggi);

prova('abitudini di oggi: previste, fatte, quantità', () => {
  const v = M.abitudiniDelGiorno(E.abitudini, oggi);
  assert.equal(v.length, 5);
  assert.equal(v.filter(x => x.fatta).length, 3);
  const acqua = v.find(x => x.nome === 'Acqua');
  assert.equal(acqua.fatta, false);
  assert.equal(acqua.dettaglio, '1,5 di 2,5 L');
  assert.equal(acqua.quota, 0.6);
  assert.equal(v[0].nome, 'Sveglia alle 7'); // prima quelle con l'ora
});
prova('serie di giorni di fila (si ferma al giorno mancato)', () => {
  const sveglia = M.abitudiniDelGiorno(E.abitudini, oggi).find(x => x.nome === 'Sveglia alle 7');
  assert.equal(sveglia.dettaglio, '13 giorni di fila'); // oggi + 12 giorni, il 13° giorno fa è saltato
});
prova('abitudine non prevista oggi non compare', () => {
  const domenica = new Date(2026, 11, 20, 12);
  const v = M.abitudiniDelGiorno(E.abitudini, domenica);
  assert.ok(!v.some(x => x.nome === 'Pianoforte'));
});
prova('nessun dato → null (la carta mostra lo stato vuoto)', () => {
  assert.equal(M.abitudiniDelGiorno(null, oggi), null);
  assert.equal(M.soldiDelMese(null, oggi), null);
  assert.equal(M.libroInLettura(null, oggi), null);
  assert.equal(M.allenamentoDiOggi(null), null);
});
prova('settimana: i giorni futuri restano vuoti', () => {
  const s = M.settimanaAbitudini(E.abitudini, new Date(2026, 11, 21, 12), oggi);
  assert.equal(s.length, 7);
  assert.equal(s[0], 3 / 5);
  assert.deepEqual(s.slice(1), [null, null, null, null, null, null]);
});
prova('allenamento: settimana e giorno non finiti, esercizi chiusi', () => {
  const a = M.allenamentoDiOggi(E.hexis);
  assert.equal(a.settimana, 38);
  assert.equal(a.nomeGiorno, 'Petto e tricipiti');
  assert.deepEqual(a.voci.map(v => v.fatta), [true, true, false, false]);
  assert.equal(a.voci[0].dettaglio, '4 × 8 · 70 kg');
  assert.equal(a.voci[1].dettaglio, '3 × 8-10 · 24 kg');
});
prova('allenamento: finito il giorno 1 si passa al giorno 2', () => {
  const d = structuredClone(E.hexis);
  for (const v of d.programma) if (v.giorno === 1) v.serie.forEach(s => { s.fatta = true; });
  assert.equal(M.allenamentoDiOggi(d).nomeGiorno, 'Schiena e bicipiti');
});
prova('soldi: le categorie neutre (investimenti) non contano', () => {
  const s = M.soldiDelMese(E.finanze, oggi);
  assert.equal(s.entrate, 1450);
  assert.equal(s.uscite, 1038);
  assert.equal(s.rimasti, 412);
  assert.equal(s.categorie.length, 4);
  assert.equal(s.categorie[3].nome, 'Altro');
  assert.equal(s.categorie[3].tot, 120 + 64 + 114); // Trasporti, Bar e Svago insieme
  assert.deepEqual(s.scadenze.map(x => x.nome), ['Luce', 'Telefono']);
  assert.equal(s.nomeMese, 'dicembre');
});
prova('soldi: i movimenti di altri mesi non contano', () => {
  const d = structuredClone(E.finanze);
  d.transactions.push({ id: 99, category: 'Spesa', amount: 1000, type: 'uscita', date: '2026-11-30' });
  assert.equal(M.soldiDelMese(d, oggi).uscite, 1038);
});
prova('libro in lettura: pagina, quota, parole della settimana', () => {
  const l = M.libroInLettura(E.libri, oggi);
  assert.equal(l.titolo, 'Il nome della rosa');
  assert.equal(l.pagina, 320);
  assert.ok(Math.abs(l.quota - 320 / 503) < 1e-9);
  assert.equal(l.parole, 3);
  assert.equal(l.capitoli, 4);
});
prova('nessun libro in lettura', () => {
  assert.deepEqual(M.libroInLettura({ libri: [{ id: 'x', stato: 'letto' }] }, oggi), { nessuno: true });
});
prova('routine: spunta, togli, quota', () => {
  const mem = new Map();
  const dep = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const d = Routine.carica(dep);
  assert.equal(Routine.quotaDelGiorno(d, oggi), 0);
  assert.equal(Routine.cambia(d, oggi, 'mattina'), true);
  Routine.salva(d, dep);
  const d2 = Routine.carica(dep);
  assert.equal(Routine.quotaDelGiorno(d2, oggi), 0.5);
  assert.equal(Routine.cambia(d2, oggi, 'mattina'), false);
  assert.equal(Routine.quotaDelGiorno(d2, oggi), 0);
});
prova('schemi: i dati di ogni app passano da Drive e tornano uguali', () => {
  for (const [id, app] of Object.entries(APP)) {
    const dati = E[id];
    const reg = R.registroVuoto();
    R.osserva(reg, dati, app.schema);
    const p = JSON.parse(JSON.stringify(R.pacchetto(reg, dati, app.schema)));
    assert.ok(R.pacchettoValido(p), id);
    const back = R.ricostruisci({}, p.elementi, app.schema);
    for (const r of app.schema.raccolte) assert.deepEqual(back[r.percorso], dati[r.percorso] ?? (r.mappa ? {} : []), `${id}.${r.percorso}`);
  }
});
prova('unione: la modifica su Drive più recente vince sul dato locale vecchio', () => {
  const app = APP.abitudini;
  const locale = structuredClone(E.abitudini);
  const reg = R.registroVuoto(); R.osserva(reg, locale, app.schema); // tutto "vecchio" (data 1)
  const remotoDati = structuredClone(E.abitudini);
  remotoDati.logs[M.chiaveGiorno(oggi)].acqua = 2.5; // sul telefono hai finito l'acqua
  const regR = R.registroVuoto(); R.osserva(regR, E.abitudini, app.schema); R.osserva(regR, remotoDati, app.schema, Date.now());
  const remoto = R.pacchetto(regR, remotoDati, app.schema);
  const unito = R.unisci(R.pacchetto(reg, locale, app.schema), remoto);
  const d = R.ricostruisci(locale, unito.elementi, app.schema);
  assert.equal(M.abitudiniDelGiorno(d, oggi).find(x => x.nome === 'Acqua').fatta, true);
});

prova('calendario: evento di Google con ora e tutto il giorno', () => {
  const a = Cal.normalizza({ id: 'x', summary: 'Dentista', location: 'Via Roma 1', start: { dateTime: '2026-12-21T09:30:00+01:00' }, end: { dateTime: '2026-12-21T10:15:00+01:00' } });
  assert.equal(a.tutto, false);
  assert.equal(a.fine - a.inizio, 45 * 60000);
  assert.equal(a.luogo, 'Via Roma 1');
  const b = Cal.normalizza({ id: 'y', start: { date: '2026-12-24' }, end: { date: '2026-12-26' } });
  assert.equal(b.tutto, true);
  assert.equal(b.titolo, '(senza titolo)');
  assert.equal(new Date(b.inizio).getDate(), 24);
  assert.equal(Cal.normalizza({ id: 'z', status: 'cancelled', start: { date: '2026-12-24' } }), null);
});
prova('calendario: eventi del giorno, prima quelli di tutto il giorno, evento di due giorni su entrambi', () => {
  const ev = eventiEsempio(oggi);
  const g = Cal.delGiorno(ev, oggi);
  assert.ok(g.length >= 3);
  for (let i = 1; i < g.length; i++) if (!g[i].tutto && !g[i - 1].tutto) assert.ok(g[i].inizio >= g[i - 1].inizio);
  const lungo = { id: 'l', titolo: 'Ferie', tutto: true, inizio: new Date(2026, 11, 24).getTime(), fine: new Date(2026, 11, 26).getTime() };
  assert.equal(Cal.delGiorno([lungo], new Date(2026, 11, 24, 12)).length, 1);
  assert.equal(Cal.delGiorno([lungo], new Date(2026, 11, 25, 12)).length, 1);
  assert.equal(Cal.delGiorno([lungo], new Date(2026, 11, 26, 12)).length, 0); // la fine è esclusa
});
prova('calendario: prossimi impegni (quelli finiti no, al massimo 3, entro 7 giorni)', () => {
  const t = new Date(2026, 11, 21, 10, 0);
  const e = (id, g, h, min = 60) => ({ id, titolo: id, tutto: false, inizio: new Date(2026, 11, g, h).getTime(), fine: new Date(2026, 11, g, h).getTime() + min * 60000 });
  const lista = [e('finito', 21, 8), e('in corso', 21, 9, 120), e('dopo', 21, 15), e('domani', 22, 9), e('lontano', 30, 9), e('quarto', 23, 9)];
  const p = Cal.prossimi(lista, t);
  assert.deepEqual(p.map(x => x.id), ['in corso', 'dopo', 'domani']);
  assert.ok(!Cal.prossimi(lista, t, 10).some(x => x.id === 'lontano'));
});
prova('calendario: la copia sostituisce solo l\'intervallo letto', () => {
  const ora = Date.now();
  const v = { eventi: [{ id: 'fuori', inizio: ora - 40 * 86400000, fine: ora - 40 * 86400000 + 3600000 }, { id: 'dentro-vecchio', inizio: ora, fine: ora + 3600000 }] };
  const c = Cal.aggiornaCopia(v, ora - 86400000, ora + 86400000, [{ id: 'dentro-nuovo', inizio: ora, fine: ora + 3600000 }]);
  assert.deepEqual(c.eventi.map(x => x.id).sort(), ['dentro-nuovo', 'fuori']);
  const vecchissimo = { eventi: [{ id: 'anno scorso', inizio: ora - 200 * 86400000, fine: ora - 200 * 86400000 + 1 }] };
  assert.equal(Cal.aggiornaCopia(vecchissimo, ora, ora + 1, []).eventi.length, 0);
});
prova('calendario: link per un nuovo evento con data e ora', () => {
  assert.equal(Cal.linkNuovo(new Date(2026, 0, 5)), 'https://calendar.google.com/calendar/r/eventedit?dates=20260105T090000/20260105T100000');
});

console.log(`\n${fatti} ok, ${falliti} non riuscite`);
process.exit(falliti ? 1 : 0);
