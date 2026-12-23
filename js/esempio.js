// DATI DI ESEMPIO, nello stesso formato delle app: servono per provare la dashboard (indirizzo con ?esempio)
// e per i test. Non vengono mai salvati da nessuna parte.
import { chiaveGiorno } from './modello.js';

const giorno = (oggi, n) => { const d = new Date(oggi); d.setDate(d.getDate() + n); return chiaveGiorno(d); };

export function esempio(oggi = new Date()) {
  const k = chiaveGiorno(oggi);
  const tutti = [0, 1, 2, 3, 4, 5, 6];
  const habits = [
    { id: 'sveglia', name: 'Sveglia alle 7', type: 'check', target: 1, unit: '', step: 1, days: tutti, created: giorno(oggi, -60), notifica: { ora: '07:00', ripeti: 0, fino: '' } },
    { id: 'inglese', name: 'Inglese', type: 'qty', target: 20, unit: 'minuti', step: 5, days: tutti, created: giorno(oggi, -60) },
    { id: 'proteine', name: 'Proteine', type: 'qty', target: 150, unit: 'g', step: 10, days: tutti, created: giorno(oggi, -60) },
    { id: 'acqua', name: 'Acqua', type: 'qty', target: 2.5, unit: 'L', step: 0.25, days: tutti, created: giorno(oggi, -60) },
    { id: 'piano', name: 'Pianoforte', type: 'check', target: 1, unit: '', step: 1, days: [1, 2, 3, 4, 5], created: giorno(oggi, -60), notifica: { ora: '21:30', ripeti: 0, fino: '' } }
  ];
  const logs = {};
  for (let i = 1; i <= 14; i++) {
    const g = giorno(oggi, -i);
    logs[g] = { sveglia: i === 13 ? 0 : 1, inglese: i % 4 ? 20 : 10, proteine: 150, acqua: i % 3 ? 2.5 : 2, piano: i % 2 };
  }
  logs[k] = { sveglia: 1, inglese: 20, proteine: 150, acqua: 1.5 };

  const esercizi = [
    { id: 'e1', nome: 'Panca piana', gruppo: 'Petto' },
    { id: 'e2', nome: 'Spinte manubri inclinata', gruppo: 'Petto' },
    { id: 'e3', nome: 'Croci ai cavi', gruppo: 'Petto' },
    { id: 'e4', nome: 'French press', gruppo: 'Tricipiti' }
  ];
  const serie = (n, min, max, kg, fatte) => Array.from({ length: n }, (_, i) => ({ ripMin: min, ripMax: max, rirTarget: 1, kgTarget: kg, kg: i < fatte ? kg : null, rip: i < fatte ? max : null, rir: null, fatta: i < fatte }));
  const programma = [
    { id: 'p1', settimana: 38, giorno: 1, nomeGiorno: 'Petto e tricipiti', ordine: 1, esercizioId: 'e1', serie: serie(4, 8, 8, 70, 4) },
    { id: 'p2', settimana: 38, giorno: 1, nomeGiorno: 'Petto e tricipiti', ordine: 2, esercizioId: 'e2', serie: serie(3, 8, 10, 24, 3) },
    { id: 'p3', settimana: 38, giorno: 1, nomeGiorno: 'Petto e tricipiti', ordine: 3, esercizioId: 'e3', serie: serie(3, 12, 12, 15, 0) },
    { id: 'p4', settimana: 38, giorno: 1, nomeGiorno: 'Petto e tricipiti', ordine: 4, esercizioId: 'e4', serie: serie(3, 10, 10, 25, 0) },
    { id: 'v1', settimana: 37, giorno: 1, nomeGiorno: 'Petto e tricipiti', ordine: 1, esercizioId: 'e1', serie: serie(4, 8, 8, 67.5, 4) },
    { id: 'v2', settimana: 37, giorno: 1, nomeGiorno: 'Petto e tricipiti', ordine: 2, esercizioId: 'e3', serie: serie(3, 12, 12, 12.5, 3) },
    { id: 'p5', settimana: 38, giorno: 2, nomeGiorno: 'Schiena e bicipiti', ordine: 1, esercizioId: 'e1', serie: serie(3, 8, 8, 60, 0) }
  ];

  const mese = k.slice(0, 7);
  const tx = (id, category, amount, type, dd) => ({ id, category, amount, type, date: `${mese}-${String(dd).padStart(2, '0')}`, note: '', accountId: 1 });
  const transactions = [
    tx(1, 'Stipendio', 1450, 'entrata', 1),
    tx(2, 'Spesa', 310, 'uscita', 3), tx(3, 'Casa', 240, 'uscita', 5), tx(4, 'Formazione', 190, 'uscita', 8),
    tx(5, 'Trasporti', 120, 'uscita', 9), tx(6, 'Bar', 64, 'uscita', 10), tx(7, 'Svago', 114, 'uscita', 12),
    tx(8, 'Investimenti', 300, 'uscita', 2) // neutra: non conta nelle spese
  ];
  const expenseCategories = [
    { id: 'c1', name: 'Spesa', color: '#7fa08d', neutral: false }, { id: 'c2', name: 'Casa', color: '#c9a26b', neutral: false },
    { id: 'c3', name: 'Formazione', color: '#8592bd', neutral: false }, { id: 'c4', name: 'Trasporti', color: '#b48aa0', neutral: false },
    { id: 'c5', name: 'Investimenti', color: '#6b6862', neutral: true }
  ];
  const upcoming = [
    { id: 'u1', label: 'Luce', amount: 64.2, date: giorno(oggi, 7), category: 'Casa', recurrence: 'monthly' },
    { id: 'u2', label: 'Telefono', amount: 9.99, date: giorno(oggi, 9), category: 'Abbonamenti', recurrence: 'monthly' }
  ];

  const libri = [
    { id: 'l1', titolo: 'Il nome della rosa', autore: 'Umberto Eco', pagine: 503, pagina: 320, stato: 'leggendo', copertina: null, iniziato: giorno(oggi, -20),
      capitoli: [{ id: 'k1' }, { id: 'k2' }, { id: 'k3' }, { id: 'k4' }], citazioni: [], personaggi: [] }
  ];
  const parole = [
    { id: 'w1', parola: 'abbazia', libroId: 'l1', data: giorno(oggi, -1) },
    { id: 'w2', parola: 'scriptorium', libroId: 'l1', data: giorno(oggi, -3) },
    { id: 'w3', parola: 'eresiarca', libroId: 'l1', data: giorno(oggi, -5) }
  ];

  return {
    abitudini: { version: 4, habits, logs, journal: {}, settings: {} },
    hexis: { versione: 1, profilo: { nome: 'Gabriele', modalita: 'coach' }, esercizi, programma, checkin: [], sessioni: [], clienti: [] },
    finanze: { accounts: [{ id: 1, name: 'Conto corrente', balance: 2840.5 }, { id: 2, name: 'Contanti', balance: 65, startBalance: 65 }], goal: { label: 'Fondo emergenza', target: 5000, current: 2200 }, transactions, upcoming, expenseCategories, incomeCategories: [{ id: 'i1', name: 'Stipendio', color: '#5b8c6e', neutral: false }] },
    libri: { version: 1, libri, parole, letture: [{ id: 's1', libroId: 'l1', giorno: giorno(oggi, -1), minuti: 30 }] }
  };
}

// Eventi di calendario di esempio, già nel formato della dashboard (vedi calendario.js, normalizza)
export function eventiEsempio(oggi = new Date()) {
  const e = (id, giorni, h, m, durataMin, titolo, luogo = '') => {
    const i = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + giorni, h, m);
    return { id, titolo, luogo, tutto: false, inizio: i.getTime(), fine: i.getTime() + durataMin * 60000, link: '' };
  };
  const tutto = (id, giorni, titolo) => {
    const i = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + giorni);
    return { id, titolo, luogo: '', tutto: true, inizio: i.getTime(), fine: i.getTime() + 86400000, link: '' };
  };
  return [
    e('a', 0, 9, 30, 60, 'Corso di inglese'), e('b', 0, 20, 30, 45, 'Chiamata progetto siti'),
    e('c', 1, 10, 0, 90, 'Lezione di pianoforte'), e('d', 2, 18, 0, 90, 'Palestra · Giorno B', 'Palestra'),
    tutto('e', 3, 'Vigilia di Natale'), tutto('f', 4, 'Natale'), e('g', 6, 11, 0, 60, 'Mercatino dei libri'),
    e('h', -2, 18, 0, 90, 'Palestra · Giorno A', 'Palestra'), e('i', -5, 15, 0, 60, 'Dentista'),
    e('j', 9, 19, 0, 120, 'Cena con gli amici'), e('k', 0, 7, 0, 30, 'Sveglia e colazione'),
    e('l', 10, 9, 0, 60, 'Riunione siti'), e('m', 10, 14, 0, 60, 'Call cliente'), e('n', 10, 17, 0, 30, 'Commercialista'), e('o', 10, 19, 0, 60, 'Allenamento')
  ];
}

// L'archivio della dashboard (vedi archivio.js): routine, studio, spesa, pasti e note di esempio
export function archivioEsempio(oggi = new Date()) {
  const k = chiaveGiorno(oggi), ms = n => { const d = new Date(oggi); d.setDate(d.getDate() + n); return d; };
  const passi = nomi => nomi.map(nome => ({ id: nome.toLowerCase().replace(/ /g, '-'), nome }));
  const tutti = [0, 1, 2, 3, 4, 5, 6];
  const routine = [
    { id: 'mattina', nome: 'Mattina', ora: '07:15', giorni: tutti, passi: passi(['Viso', 'Denti', 'Integratori']), ordine: 0 },
    { id: 'sera', nome: 'Sera', ora: '23:00', giorni: tutti, passi: passi(['Viso', 'Denti', 'Prepara lo zaino']), ordine: 1 }
  ];
  const di = r => r.passi.map(p => `${r.id}/${p.id}`), fatte = { [k]: di(routine[0]) };
  for (let i = 1; i <= 9; i++) fatte[giorno(oggi, -i)] = [...di(routine[0]), ...(i % 5 ? di(routine[1]) : ['sera/denti'])];
  const materie = [{ id: 'm1', nome: 'Inglese', colore: '#6c7fb8' }, { id: 'm2', nome: 'Marketing', colore: '#d08a4a' }, { id: 'm3', nome: 'Pianoforte', colore: '#4f9a94' }];
  const sessioni = [];
  for (let i = 0; i < 80; i++) {
    if (i % 6 === 5) continue;
    for (let j = 0; j < 1 + (i * 7) % 4; j++) {
      const g = ms(-i); g.setHours(9 + j * 2, (i * 13) % 60, 0, 0);
      sessioni.push({ id: `s${i}-${j}`, giorno: chiaveGiorno(g), inizio: g.getTime(), fine: g.getTime() + 25 * 60000, minuti: 25 + ((i + j) % 3) * 10, materiaId: ['m1', 'm2', 'm3'][(i + j) % 3], compitoId: i === 0 ? 'c1' : '', tipo: 'pomodoro', intera: true, nota: j === 1 && i < 3 ? 'Da rivedere gli ultimi esercizi' : '' });
    }
  }
  return {
    versione: 2, routine, fatte, materie, sessioni,
    studio: { obiettivo: 120 },
    compiti: [
      { id: 'c1', testo: 'Esercizi sul present perfect', materiaId: 'm1', scadenza: k, stima: 2, fatto: null, creato: 1 },
      { id: 'c2', testo: 'Capitolo 4: posizionamento', materiaId: 'm2', scadenza: giorno(oggi, 2), stima: 3, fatto: null, creato: 2 },
      { id: 'c3', testo: 'Ripassare i vocaboli della settimana', materiaId: 'm1', scadenza: '', stima: 0, fatto: k, creato: 3 }
    ],
    esami: [{ id: 'x1', nome: 'Certificazione B2', data: giorno(oggi, 24), materiaId: 'm1' }, { id: 'x2', nome: 'Verifica di marketing', data: giorno(oggi, 9), materiaId: 'm2' }],
    carte: [
      { id: 'f1', materiaId: 'm1', fronte: 'Come si dice “rimandare”?', retro: 'to put off, to postpone', livello: 0, prossima: k, ripassi: 0 },
      { id: 'f2', materiaId: 'm2', fronte: 'Cosa sono le 4 P?', retro: 'Prodotto, prezzo, punto vendita, promozione', livello: 2, prossima: k, ripassi: 2 },
      { id: 'f3', materiaId: 'm1', fronte: 'Passato di “to seek”', retro: 'sought', livello: 3, prossima: giorno(oggi, 4), ripassi: 3 }
    ],
    pensieri: [{ id: 't1', testo: 'Rispondere alla mail del corso', creato: 1 }],
    spesa: ['Latte', 'Pane integrale', 'Petto di pollo', 'Banane', 'Riso basmati', 'Detersivo piatti'].map((testo, i) => ({ id: `q${i}`, testo, preso: i === 1, creato: i })),
    abituali: { uova: { testo: 'Uova', volte: 6 }, latte: { testo: 'Latte', volte: 5 }, 'yogurt greco': { testo: 'Yogurt greco', volte: 4 }, tonno: { testo: 'Tonno', volte: 2 } },
    pasti: {
      [k]: { colazione: 'Yogurt greco e avena', pranzo: 'Pollo e riso' },
      [giorno(oggi, 1)]: { pranzo: 'Pasta al tonno', cena: 'Uova e verdure' },
      [giorno(oggi, -7)]: { colazione: 'Pane e uova', pranzo: 'Riso e ceci', cena: 'Salmone' }
    },
    visioni: [
      { id: 'g1', titolo: 'Frieren', link: 'https://example.com/anime/frieren', tipo: 'anime', stato: 'guardo', stagione: 1, episodio: 12, episodi: 28, aggiornato: 3 },
      { id: 'g2', titolo: 'Interstellar', link: 'https://example.com/film/interstellar', tipo: 'film', stato: 'guardo', stagione: 0, episodio: 0, episodi: 0, aggiornato: 2 },
      { id: 'g3', titolo: 'Dark', link: '', tipo: 'serie', stato: 'vedere', stagione: 0, episodio: 0, episodi: 26, aggiornato: 1 }
    ],
    note: [
      { id: 'n1', titolo: 'Idee per i siti', testo: 'Una pagina sola per i ristoranti.\nMenu leggibile dal telefono, prenotazione con un tocco.', fissata: true, creata: 1, modificata: Date.now() - 3600000 },
      { id: 'n2', titolo: 'Libri da cercare', testo: 'Le città invisibili\nIl deserto dei tartari', fissata: false, creata: 2, modificata: Date.now() - 90000000 }
    ]
  };
}
