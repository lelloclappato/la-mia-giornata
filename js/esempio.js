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
    finanze: { accounts: [], transactions, upcoming, expenseCategories, incomeCategories: [] },
    libri: { version: 1, libri, parole, letture: [{ id: 's1', libroId: 'l1', giorno: giorno(oggi, -1), minuti: 30 }] }
  };
}
