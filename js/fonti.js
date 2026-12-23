// LE FONTI: i dati delle mie app, da leggere e da modificare come farebbero le app stesse.
//
// Dove stanno:
//  1. nel localStorage del browser: tutte le app stanno su lelloclappato.github.io e lo condividono;
//  2. nella copia su Google Drive (cartella nascosta delle app): se sei collegato a Google in una qualunque
//     delle app, lo sei anche qui.
//
// Come si modifica senza rovinare niente (funzione modifica):
//  - si rileggono i dati appena prima di cambiarli, si cambia solo quello che serve e si riscrivono nel formato dell'app;
//  - si aggiorna il registro della sincronizzazione dell'app con lo stesso codice delle app (js/sincro/),
//    quindi la modifica parte per Drive e arriva agli altri dispositivi;
//  - le app aperte in un'altra finestra si accorgono della modifica e rileggono (funzione riallinea di ogni app).
import * as R from './sincro/registro.js';
import * as drive from './sincro/drive.js';
import { creaAccesso, errore } from './sincro/google.js';
import { creaSincro } from './sincro/sincro.js';
import { ricalcolaSaldi } from './azioni.js';

// L'ID client OAuth del progetto Google Cloud "Le mie app", lo stesso di tutte le app (è pubblico).
export const GOOGLE_CLIENT_ID = '494586901323-p0t3hln8h1rjg8jqhh4a9frl0ncap7h3.apps.googleusercontent.com';

// Per ogni app: dove salva i dati nel browser, il file su Drive, lo "schema" della sincronizzazione e la "base"
// (i campi che non si sincronizzano, per quando i dati arrivano su un dispositivo dove l'app non è mai stata aperta).
// Gli schemi sono copiati dal file sincronizzazione.js di ogni app: se lì cambiano, vanno cambiati anche qui.
export const APP = {
  abitudini: {
    nome: 'Le mie abitudini', url: '../le-mie-abitudini/',
    chiave: 'abitudini-app-v1', prefisso: 'abitudini', file: 'abitudini.json',
    base: { version: 4, lastBackup: null },
    valido: d => Array.isArray(d.habits) && !!d.logs && typeof d.logs === 'object',
    schema: {
      raccolte: [
        { percorso: 'habits', chiave: h => h.id },
        { percorso: 'logs', mappa: true },
        { percorso: 'journal', mappa: true },
        { percorso: 'traguardi', chiave: t => `${t.giorni}-${t.raggiunto}` }
      ],
      singoli: ['settings', 'obiettivo', 'gioco']
    }
  },
  hexis: {
    nome: 'Hexis', url: '../rvg-coaching/',
    chiave: 'rvg-coaching-v1', prefisso: 'rvg-coaching', file: 'rvg-coaching.json',
    base: { versione: 1, ultimoBackup: null },
    valido: d => Array.isArray(d.programma) && Array.isArray(d.esercizi),
    schema: {
      raccolte: [
        { percorso: 'esercizi', chiave: e => e.id },
        { percorso: 'programma', chiave: v => v.id },
        { percorso: 'checkin', chiave: c => c.settimana },
        { percorso: 'sessioni', chiave: x => `${x.settimana}-${x.giorno}` },
        { percorso: 'clienti', chiave: c => c.id }
      ],
      singoli: ['profilo']
    }
  },
  finanze: {
    nome: 'Le mie finanze', url: '../le-mie-finanze/',
    chiave: 'finanze-personali-data', prefisso: 'finanze', file: 'finanze.json',
    base: { dataVersion: 2, lastBackupAt: null },
    sistema: ricalcolaSaldi, // come fa l'app dopo ogni unione: il saldo è sempre la somma dei movimenti
    valido: d => Array.isArray(d.transactions),
    schema: {
      raccolte: [
        { percorso: 'accounts', chiave: x => x.id },
        { percorso: 'transactions', chiave: x => x.id },
        { percorso: 'debts', chiave: x => x.id },
        { percorso: 'upcoming', chiave: x => x.id },
        { percorso: 'portfolios', chiave: x => x.id },
        { percorso: 'portfolio', chiave: x => x.id },
        { percorso: 'expenseCategories', chiave: x => x.id },
        { percorso: 'incomeCategories', chiave: x => x.id },
        { percorso: 'history', chiave: x => x.m }
      ],
      singoli: ['goal', 'transferLog']
    }
  },
  libri: {
    nome: 'I miei libri', url: '../i-miei-libri/',
    chiave: 'libri-app-v1', prefisso: 'libri', file: 'libri.json',
    base: { version: 1, ultimoBackup: null },
    valido: d => Array.isArray(d.libri),
    schema: {
      raccolte: [
        { percorso: 'libri', chiave: l => l.id, figli: [
          { campo: 'capitoli', chiave: c => c.id },
          { campo: 'citazioni', chiave: c => c.id },
          { campo: 'personaggi', chiave: p => p.id }
        ] },
        { percorso: 'parole', chiave: p => p.id },
        { percorso: 'letture', chiave: s => s.id }
      ],
      singoli: ['impostazioni', 'timer', 'scartati']
    }
  }
};

export const accesso = creaAccesso({ clientId: GOOGLE_CLIENT_ID });

function leggiJSON(chiave) {
  try { return JSON.parse(localStorage.getItem(chiave) || 'null'); } catch (e) { return null; }
}
const presente = id => localStorage.getItem(APP[id].chiave) !== null;

// I dati di un'app salvati in questo browser (null se non è mai stata aperta qui, o se sono illeggibili).
export function locale(id) {
  const d = leggiJSON(APP[id].chiave);
  return d && typeof d === 'object' && APP[id].valido(d) ? d : null;
}
export function locali() {
  return Object.fromEntries(Object.keys(APP).map(id => [id, locale(id)]));
}

// Le app che su questo dispositivo hanno dati diversi da quelli dell'account e mai uniti: la domanda
// "cosa vuoi tenere?" la fa l'app, quindi finché non la si apre qui si legge soltanto.
const daUnire = new Set();
export const soloLettura = id => daUnire.has(id);

function scriviLocale(id, d) {
  const app = APP[id];
  if (app.sistema) app.sistema(d);
  localStorage.setItem(app.chiave, JSON.stringify(d));
}

const sincri = Object.fromEntries(Object.entries(APP).map(([id, app]) => [id, creaSincro({
  prefisso: app.prefisso, nomeFile: app.file, schema: app.schema, clientId: GOOGLE_CLIENT_ID, accesso, attesa: 2000,
  leggiDati: () => locale(id),
  scriviDati: nuovi => { if (app.valido(nuovi)) scriviLocale(id, nuovi); },
  // mai 'annulla' (scollegherebbe Google da tutte le app): si interrompe e basta
  chiediPrimaUnione: async () => { daUnire.add(id); throw errore('da-unire', `Apri una volta ${app.nome} per unire i dati.`); }
})]));

// Cambia i dati di un'app: fn riceve i dati attuali e li modifica. Restituisce i dati nuovi, o lancia un errore da mostrare.
export function modifica(id, fn) {
  const app = APP[id];
  if (daUnire.has(id)) throw new Error(`Prima apri ${app.nome} su questo dispositivo: deve unire i dati con quelli dell’account.`);
  const d = locale(id);
  if (!d) throw new Error(`Non trovo i dati di ${app.nome} su questo dispositivo.`);
  sincri[id].dopoSalvataggio(); // il registro descrive i dati di adesso: la differenza sarà solo questa modifica
  fn(d);
  try { scriviLocale(id, d); } catch (e) { throw new Error('Non riesco a salvare: la memoria del browser è piena.'); }
  sincri[id].dopoSalvataggio();
  return d;
}

// Il pacchetto su Drive di un'app (null se l'app non ha mai sincronizzato).
async function remotoDi(token, app) {
  let remoto = null;
  for (const f of (await drive.trova(token, app.file)).reverse()) {
    const p = await drive.leggi(token, f.id);
    if (R.pacchettoValido(p)) remoto = remoto ? R.unisci(remoto, p) : p;
  }
  return remoto;
}

// L'app non è mai stata aperta qui: i suoi dati arrivano da Drive, pronti da usare e da modificare.
async function porta(id, token) {
  const app = APP[id];
  const remoto = await remotoDi(token, app);
  if (!remoto || presente(id)) return;
  const d = R.ricostruisci({ ...app.base }, remoto.elementi, app.schema);
  if (!app.valido(d)) return;
  scriviLocale(id, d);
  const registro = R.registroVuoto();
  R.allinea(registro, d, app.schema, remoto);
  registro.sincronizzato = true; registro.ultima = Date.now();
  localStorage.setItem(app.prefisso + '-sincro', JSON.stringify(registro));
}

// Dati di qui e dell'account uniti solo per mostrarli, senza salvare niente (app "da unire").
async function anteprima(id, token) {
  const app = APP[id], qui = locale(id);
  const remoto = await remotoDi(token, app);
  if (!remoto) return qui;
  const registro = leggiJSON(app.prefisso + '-sincro') || R.registroVuoto();
  R.osserva(registro, qui, app.schema);
  const d = R.ricostruisci(qui, R.unisci(R.pacchetto(registro, qui, app.schema), remoto).elementi, app.schema);
  return app.valido(d) ? d : qui;
}

// Sincronizza tutte le app con Drive. Restituisce { dati, errore }, o null se non sei collegato a Google.
export async function daDrive() {
  if (!accesso.valido()) return null;
  let token;
  try { token = await accesso.token(); } catch (e) { return { dati: locali(), errore: e.message }; }
  if (!token) return null;
  const dati = {};
  let problema = '';
  await Promise.all(Object.keys(APP).map(async id => {
    try {
      if (!presente(id)) await porta(id, token);
      else if (locale(id)) {
        daUnire.delete(id);
        const s = await sincri[id].sincronizza();
        if (daUnire.has(id)) { dati[id] = await anteprima(id, token); return; }
        if (s.errore) problema = s.errore;
      }
    } catch (e) {
      if (e.codice === 'scaduto') accesso.scaduto();
      problema = e.message;
    }
    dati[id] = locale(id);
  }));
  return { dati, errore: problema };
}
