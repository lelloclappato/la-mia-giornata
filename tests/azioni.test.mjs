// Prove di quello che la dashboard scrive: nei dati delle app e nel suo archivio.
// Si lanciano con:  node tests/azioni.test.mjs
import assert from 'node:assert/strict';
import * as Az from '../js/azioni.js';
import * as M from '../js/modello.js';
import * as Routine from '../js/routine.js';
import * as Studio from '../js/studio.js';
import * as T from '../js/timer.js';
import * as V from '../js/visioni.js';
import * as Spesa from '../js/spesa.js';
import { completa, passiDa, STUDIO_BASE } from '../js/formato.js';
import { esempio, archivioEsempio } from '../js/esempio.js';

let fatti = 0, falliti = 0;
function prova(nome, fn) {
  try { fn(); fatti++; console.log('ok  ', nome); }
  catch (e) { falliti++; console.log('NO  ', nome, '\n     ', e.message); }
}
const oggi = new Date(2026, 11, 21, 20, 0), k = '2026-12-21';
const nuovo = () => esempio(oggi);
let conta = 0;
const uid = () => 'id' + ++conta;

/* ---------- Abitudini ---------- */
prova('abitudine: segnare, azzerare, niente valori negativi né code di decimali', () => {
  const d = nuovo().abitudini;
  Az.segnaAbitudine(d, 'acqua', k, 1.5 + 0.1 + 0.2);
  assert.equal(d.logs[k].acqua, 1.8);
  Az.segnaAbitudine(d, 'acqua', k, -3);
  assert.ok(!('acqua' in d.logs[k]));
  const vuoto = { logs: {} };
  Az.segnaAbitudine(vuoto, 'x', k, 1); Az.segnaAbitudine(vuoto, 'x', k, 0);
  assert.deepEqual(vuoto.logs, {}); // un giorno senza niente non resta nei dati, come nell'app
});
prova('diario: umore e nota convivono, tolti entrambi il giorno sparisce', () => {
  const d = {};
  Az.segnaDiario(d, k, 'mood', 4); Az.segnaDiario(d, k, 'note', 'Bene');
  assert.deepEqual(d.journal[k], { mood: 4, note: 'Bene' });
  Az.segnaDiario(d, k, 'mood', null); Az.segnaDiario(d, k, 'note', '');
  assert.deepEqual(d.journal, {});
});

/* ---------- Allenamento ---------- */
prova('esercizio: tutte le serie prendono carico e ripetizioni del programma, il cronometro parte', () => {
  const d = nuovo().hexis;
  Az.segnaEsercizio(d, 'p3', true, 1000);
  const v = d.programma.find(x => x.id === 'p3');
  assert.ok(v.serie.every(s => s.fatta && s.kg === 15 && s.rip === 12));
  assert.deepEqual(d.sessioni, [{ settimana: 38, giorno: 1, inizio: 1000, fine: null }]);
  Az.segnaEsercizio(d, 'p4', true, 5000); // era l'ultimo: l'allenamento è finito
  assert.equal(d.sessioni[0].fine, 5000);
});
prova('serie: ripetizioni a intervallo restano da scrivere, i chili scritti a mano non si toccano', () => {
  const d = nuovo().hexis, v = d.programma.find(x => x.id === 'p2');
  v.serie.forEach(s => { s.fatta = false; s.kg = null; s.rip = null; });
  Az.scriviSerie(d, 'p2', 0, 'kg', 26);
  Az.segnaSerie(d, 'p2', 0, true, 1); Az.segnaSerie(d, 'p2', 1, true, 2);
  assert.deepEqual([v.serie[0].kg, v.serie[0].rip, v.serie[1].kg], [26, null, 24]);
});
prova('allenamento: il giorno iniziato oggi resta mostrato anche da finito, con i pesi dell’altra volta', () => {
  const d = nuovo().hexis;
  Az.segnaEsercizio(d, 'p3', true, oggi.getTime()); Az.segnaEsercizio(d, 'p4', true, oggi.getTime());
  const a = M.allenamentoDiOggi(d, oggi);
  assert.equal(a.nomeGiorno, 'Petto e tricipiti'); assert.ok(a.completo);
  assert.equal(a.voci[0].prima[0].kg, 67.5);
  const domani = new Date(2026, 11, 22, 9);
  assert.equal(M.allenamentoDiOggi(d, domani).nomeGiorno, 'Schiena e bicipiti');
});
prova('esercizio saltato: chiude il giorno e si può riprendere', () => {
  const d = nuovo().hexis;
  Az.segnaEsercizio(d, 'p3', true, 1); Az.saltaEsercizio(d, 'p4', true, 9);
  assert.equal(d.sessioni[0].fine, 9);
  Az.segnaEsercizio(d, 'p4', false);
  assert.equal(d.programma.find(x => x.id === 'p4').saltato, false);
});

/* ---------- Soldi ---------- */
prova('movimenti: aggiungere, correggere e togliere tiene giusto il saldo', () => {
  const d = nuovo().finanze, prima = d.accounts[0].balance;
  const id = Az.aggiungiMovimento(d, { tipo: 'uscita', importo: 12.345, categoria: 'Bar', data: k, conto: 1 });
  assert.equal(d.accounts[0].balance, Math.round((prima - 12.35) * 100) / 100);
  Az.cambiaMovimento(d, id, { tipo: 'uscita', importo: 10, categoria: 'Bar', data: k, conto: 2 }); // cambia conto
  assert.deepEqual(d.accounts.map(a => a.balance), [prima, 55]);
  Az.togliMovimento(d, id);
  assert.deepEqual(d.accounts.map(a => a.balance), [prima, 65]);
});
prova('movimenti: due aggiunti nello stesso istante hanno id diversi', () => {
  const d = nuovo().finanze, x = { tipo: 'uscita', importo: 1, categoria: 'Bar', data: k };
  assert.notEqual(Az.aggiungiMovimento(d, x), Az.aggiungiMovimento(d, x));
});

/* ---------- Libri ---------- */
prova('libro: pagina avanti nel diario, correzione indietro, mai oltre la fine', () => {
  const d = nuovo().libri;
  assert.equal(Az.segnaPagina(d, 'l1', 340, uid, oggi), false);
  assert.deepEqual([d.libri[0].pagina, d.letture.at(-1).da, d.letture.at(-1).a], [340, 320, 340]);
  Az.segnaPagina(d, 'l1', 330, uid, oggi);
  assert.equal(d.letture.at(-1).a, 330);
  assert.equal(Az.segnaPagina(d, 'l1', 9999, uid, oggi), true);
  assert.equal(d.libri[0].pagina, 503);
});

/* ---------- Archivio e routine ---------- */
prova('archivio: i dati vecchi (versione 1) diventano passi già spuntati', () => {
  const d = completa({ versione: 1, routine: [{ id: 'mattina', nome: 'Mattina', dettaglio: 'viso, denti, integratori', ora: '' }], fatte: { [k]: ['mattina'] } });
  assert.deepEqual(d.routine[0].passi.map(p => p.nome), ['Viso', 'Denti', 'Integratori']);
  assert.equal(Routine.quotaDelGiorno(d, oggi), 1);
  assert.deepEqual(completa(JSON.parse(JSON.stringify(d))), d); // convertire due volte non cambia niente
});
prova('archivio: dati assenti o rovinati non bloccano la pagina', () => {
  for (const x of [null, {}, { routine: 'no', fatte: 3, note: [null, 5, { id: 'a' }], studio: null }]) {
    const d = completa(x);
    assert.ok(d.routine.length >= 1); assert.deepEqual(d.studio, STUDIO_BASE);
  }
  assert.deepEqual(completa({ versione: 2, routine: [] }).routine, []); // tolte tutte: restano tolte
});
prova('passi con lo stesso nome hanno id diversi', () => assert.deepEqual(passiDa(['Denti', 'Denti']).map(p => p.id), ['denti', 'denti-2']));
prova('routine: un passo, tutta, giorni di fila, giorni non previsti saltati', () => {
  const d = completa({ versione: 2, routine: [{ id: 'r', nome: 'R', ora: '', giorni: [1, 3], passi: passiDa(['A', 'B']) }] });
  Routine.segna(d, oggi, 'r', 'a', true);
  assert.equal(Routine.quotaDelGiorno(d, oggi), 0.5);
  Routine.segna(d, oggi, 'r', null, true);
  Routine.segna(d, new Date(2026, 11, 16), 'r', null, true); // il mercoledì prima
  assert.equal(Routine.serie(d, d.routine[0], oggi), 2);
  assert.equal(Routine.quotaDelGiorno(d, new Date(2026, 11, 22)), null);
  Routine.segna(d, oggi, 'r', null, false);
  assert.ok(!(k in d.fatte));
});

/* ---------- Studio ---------- */
const chiave = M.chiaveGiorno, S = { ...STUDIO_BASE }, MIN = 60000;
prova('timer: pausa e ripresa contano solo il tempo di lavoro', () => {
  let t = T.avvia(T.nuovo(), 0);
  t = T.pausa(t, 10 * MIN); assert.equal(T.resto(t, S, 99 * MIN), 15 * MIN);
  t = T.avvia(t, 60 * MIN); assert.equal(T.resto(t, S, 70 * MIN), 5 * MIN);
  const s = T.sessioneDi(t, S, 75 * MIN, chiave);
  assert.deepEqual([s.minuti, s.intera, s.fine], [25, true, 75 * MIN]);
});
prova('timer: chiuso il browser per ore, la sessione vale 25 minuti e non di più', () => {
  const s = T.sessioneDi(T.avvia(T.nuovo(), 0), S, 600 * MIN, chiave);
  assert.deepEqual([s.minuti, s.fine], [25, 25 * MIN]);
});
prova('timer: pausa lunga ogni 4 pomodori interi, poi il giro riparte', () => {
  let t = T.nuovo(); const fasi = [];
  for (let i = 0; i < 9; i++) { t = T.faseDopo(t, S, true); fasi.push(t.fase); }
  assert.deepEqual(fasi, ['pausa', 'lavoro', 'pausa', 'lavoro', 'pausa', 'lavoro', 'lunga', 'lavoro', 'pausa']);
  assert.equal(T.faseDopo(T.nuovo(), S, false).giro, 0); // interrotto: non conta
});
prova('timer: sotto il minuto e nelle pause non si salva niente', () => {
  assert.equal(T.sessioneDi(T.avvia(T.nuovo(), 0), S, 59000, chiave), null);
  assert.equal(T.sessioneDi({ ...T.avvia(T.nuovo(), 0), fase: 'pausa' }, S, 5 * MIN, chiave), null);
});
prova('riepilogo: minuti di oggi, settimana, giorni di fila, materia tolta', () => {
  const d = completa(archivioEsempio(oggi)), r = Studio.riepilogo(d, oggi);
  assert.equal(r.oggi, d.sessioni.filter(s => s.giorno === k).reduce((x, s) => x + s.minuti, 0));
  assert.equal(r.serie, 5);
  assert.equal(r.perMateria.reduce((x, m) => x + m.minuti, 0), r.settimana);
  d.materie = [];
  assert.equal(Studio.riepilogo(d, oggi).perMateria[0].nome, 'Senza materia');
  const g = Studio.griglia(d, oggi);
  assert.equal(g.length, 16); assert.equal(g[15].filter(Boolean).length, 1); // oggi è lunedì
});
prova('compiti: in ritardo prima, senza data dopo, fatti in fondo', () => {
  const d = completa({ versione: 2, compiti: [{ id: 'a', testo: 'A', creato: 1 }, { id: 'b', testo: 'B', scadenza: '2026-12-20', creato: 2 }, { id: 'c', testo: 'C', fatto: k }, { id: 'e', testo: 'E', fatto: '2026-12-19' }] });
  const l = Studio.compitiAperti(d, oggi);
  assert.deepEqual(l.map(c => c.id), ['b', 'a', 'c']); assert.ok(l[0].inRitardo && l[0].perOggi);
});
prova('carte: quella saputa si allontana, quella sbagliata resta per oggi', () => {
  const c = { id: 'x', livello: 1, prossima: k };
  assert.deepEqual([Studio.ripassata(c, true, oggi).prossima, Studio.ripassata(c, false, oggi).prossima], ['2026-12-24', k]);
});

/* ---------- Spesa ---------- */
prova('spesa: reparti delle cose comuni', () => {
  const attesi = {
    'Frutta e verdura': ['Banane', 'mele', 'Zucchine', '2 kg di patate', 'Insalata', 'Limoni', 'Aglio', 'Pere'],
    'Pane e forno': ['Pane integrale', 'Fette biscottate', 'Piadine'],
    'Carne e pesce': ['Petto di pollo', 'Salmone', 'Macinato', 'Hamburger'],
    'Latte, uova e salumi': ['Latte', 'Uova', 'Yogurt greco', 'Mozzarella', 'Prosciutto crudo', 'Burro'],
    Dispensa: ['Pasta', 'Riso basmati', 'Olio', 'Tonno', 'Farina di avena', 'Caffè', 'Burro d’arachidi', 'Ceci', 'Sale', 'Passata di pomodoro', 'Miele', 'Crema di nocciole'],
    Surgelati: ['Gelato', 'Piselli surgelati'], Bevande: ['Acqua', 'Tè verde', 'Birra'],
    'Casa e igiene': ['Detersivo piatti', 'Carta igienica', 'Dentifricio', 'Shampoo', 'Crema viso'],
    Altro: ['Regalo per Marco']
  };
  const sbagliati = Object.entries(attesi).flatMap(([r, l]) => l.filter(x => Spesa.reparto(x) !== r).map(x => `${x}: ${Spesa.reparto(x)} invece di ${r}`));
  assert.deepEqual(sbagliati, []);
});
prova('spesa: più cose insieme, niente doppioni, i decimali non si spezzano', () => {
  const d = completa({ versione: 2 });
  assert.equal(Spesa.aggiungi(d, 'latte, Uova\npane; Acqua 1,5 L', uid), 4);
  assert.equal(Spesa.aggiungi(d, 'LATTE', uid), 0);
  assert.equal(d.spesa.at(-1).testo, 'Acqua 1,5 L');
  d.spesa[0].preso = true;
  assert.equal(Spesa.aggiungi(d, 'latte', uid), 1); assert.equal(d.spesa.length, 4);
  d.spesa = [];
  assert.deepEqual(Spesa.suggerite(d), ['Latte']); // comprato due volte
});

/* ---------- Sto guardando ---------- */
prova('visioni: link puliti, quelli pericolosi o sbagliati rifiutati', () => {
  assert.equal(V.pulisciLink(' www.sito.it/anime/x '), 'https://www.sito.it/anime/x');
  assert.equal(V.pulisciLink(''), '');
  for (const x of ['javascript:alert(1)', 'javascript://a.it/%0aalert(1)', 'data:text/html,x', 'due parole', 'ciao', 'ftp://a.it/x']) assert.equal(V.pulisciLink(x), null, x);
});
prova('visioni: titolo proposto dal link', () => {
  const casi = { 'https://a.it/anime/12-one-piece': 'One piece', 'https://a.it/anime/5678-frieren/98765': 'Frieren', 'https://a.it/play/naruto-episodio-12': 'Naruto', 'https://a.it/watch/123': '', 'https://a.it/': '', 'non un link': '' };
  for (const [l, t] of Object.entries(casi)) assert.equal(V.titoloDaLink(l), t, l);
});
prova('visioni: un episodio in più, all’ultimo passa tra i finiti, il film subito', () => {
  const d = completa({ versione: 2, visioni: [{ id: 'a', tipo: 'anime', stato: 'guardo', episodio: 10, episodi: 12 }, { id: 'f', tipo: 'film', stato: 'guardo' }, { id: 's', tipo: 'serie', stato: 'guardo', episodio: 0, episodi: 0 }] });
  assert.equal(V.vistoUnAltro(d, 'a'), false); assert.equal(V.vistoUnAltro(d, 'a'), true); assert.equal(V.vistoUnAltro(d, 'f'), true); assert.equal(V.vistoUnAltro(d, 's'), false);
  assert.deepEqual(d.visioni.map(v => [v.stato, v.episodio]), [['finito', 12], ['finito', undefined], ['guardo', 1]]);
  assert.deepEqual(completa({ versione: 2 }).visioni, []); // archivi salvati prima di questa carta
});

console.log(`\n${fatti} ok, ${falliti} non riuscite`);
if (falliti) process.exit(1);
