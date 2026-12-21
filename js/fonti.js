// LE FONTI: dove la dashboard trova i dati delle mie app. Solo lettura: qui non si scrive mai niente
// nei dati delle app, così non si può rovinare nulla.
//
// Due posti, come fanno le app stesse:
//  1. il localStorage del browser: tutte le app stanno su lelloclappato.github.io e lo condividono,
//     quindi sul dispositivo dove usi le app i dati ci sono subito;
//  2. la copia su Google Drive (cartella nascosta delle app): se sei collegato a Google in una qualunque
//     delle app, lo sei anche qui, e i dati arrivano anche sul dispositivo dove le app non le apri.
// Quando ci sono tutti e due, si uniscono con le stesse regole delle app (js/sincro/registro.js):
// elemento per elemento vince la modifica più recente.
import * as R from './sincro/registro.js';
import * as drive from './sincro/drive.js';
import { creaAccesso } from './sincro/google.js';

// L'ID client OAuth del progetto Google Cloud "Le mie app", lo stesso di tutte le app (è pubblico).
const GOOGLE_CLIENT_ID = '494586901323-p0t3hln8h1rjg8jqhh4a9frl0ncap7h3.apps.googleusercontent.com';

// Per ogni app: dove salva i dati nel browser, il file su Drive e lo "schema" della sincronizzazione.
// Gli schemi sono copiati dal file sincronizzazione.js di ogni app: se lì cambiano, vanno cambiati anche qui.
export const APP = {
  abitudini: {
    nome: 'Le mie abitudini', url: '../le-mie-abitudini/',
    chiave: 'abitudini-app-v1', prefisso: 'abitudini', file: 'abitudini.json',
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

// I dati di ogni app salvati in questo browser (null dove l'app non è mai stata aperta qui).
export function locali() {
  const out = {};
  for (const [id, app] of Object.entries(APP)) {
    const d = leggiJSON(app.chiave);
    out[id] = d && typeof d === 'object' && app.valido(d) ? d : null;
  }
  return out;
}

// Il registro della sincronizzazione dell'app (quando è stato modificato ogni elemento qui).
// Lo si legge e basta: le modifiche fatte su questa copia non vengono salvate.
function registroDi(app) {
  const r = leggiJSON(app.prefisso + '-sincro');
  return r && r.impronte && r.mod && r.eliminati ? r : R.registroVuoto();
}

// Unisce i dati locali con la copia su Drive. Restituisce { dati, errore } dove dati ha solo le app trovate.
// Se non sei collegato a Google (o l'accesso non si rinnova da solo) restituisce null senza chiedere niente.
export async function daDrive(datiLocali) {
  if (!accesso.valido()) return null;
  let token;
  try { token = await accesso.token(); } catch (e) { return { dati: {}, errore: e.message }; }
  if (!token) return null;
  const dati = {};
  let errore = '';
  await Promise.all(Object.entries(APP).map(async ([id, app]) => {
    try {
      const files = await drive.trova(token, app.file);
      let remoto = null;
      for (const f of [...files].reverse()) {
        const p = await drive.leggi(token, f.id);
        if (R.pacchettoValido(p)) remoto = remoto ? R.unisci(remoto, p) : p;
      }
      if (!remoto) return;
      const locale = datiLocali[id];
      let unito = remoto;
      if (locale) {
        const reg = registroDi(app);
        R.osserva(reg, locale, app.schema);
        unito = R.unisci(R.pacchetto(reg, locale, app.schema), remoto);
      }
      const d = R.ricostruisci(locale || {}, unito.elementi, app.schema);
      if (app.valido(d)) dati[id] = d;
    } catch (e) {
      if (e.codice === 'scaduto') accesso.scaduto();
      errore = e.message;
    }
  }));
  return { dati, errore };
}
