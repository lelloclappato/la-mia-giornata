// GOOGLE CALENDAR: solo lettura degli eventi del calendario principale.
//
// Stesso progetto Google Cloud ("Le mie app") e stesso permesso dell'app Abitudini:
// calendar.events.readonly = vedere gli eventi, senza poterli cambiare.
// L'accesso si chiede con Google Identity Services (la finestra di Google, dopo un tocco) e dura un'ora:
// lo si tiene nel browser fino alla scadenza, così ricaricando la pagina non serve ritoccare.
// Gli eventi già letti restano in una copia sul dispositivo ("giornata-eventi"): la scheda Oggi li mostra
// subito, anche senza rete, e si aggiornano appena c'è un accesso valido.
// Per creare un evento si apre Google Calendar con data e ora già scritte (nessun permesso di scrittura qui).

const CLIENT_ID = '494586901323-p0t3hln8h1rjg8jqhh4a9frl0ncap7h3.apps.googleusercontent.com';
const PERMESSO = 'https://www.googleapis.com/auth/calendar.events.readonly';
const CHIAVE_ACCESSO = 'giornata-calendario';
export const CHIAVE_COPIA = 'giornata-eventi';

const leggi = (k, dep) => { try { return JSON.parse(dep.getItem(k) || 'null'); } catch (e) { return null; } };
const scrivi = (k, v, dep) => { try { if (v === null) dep.removeItem(k); else dep.setItem(k, JSON.stringify(v)); } catch (e) {} };

export function errore(codice, messaggio) { const e = new Error(messaggio); e.codice = codice; return e; }

/* ---------- Trasformare un evento di Google in quello che serve alla dashboard ---------- */
const aData = s => { const [a, m, g] = s.split('-').map(Number); return new Date(a, m - 1, g); };
export function normalizza(ev) {
  if (!ev || ev.status === 'cancelled' || !ev.start) return null;
  const tutto = !!ev.start.date;
  const inizio = tutto ? aData(ev.start.date) : new Date(ev.start.dateTime);
  const fine = tutto ? aData(ev.end && ev.end.date ? ev.end.date : ev.start.date) : new Date(ev.end && ev.end.dateTime ? ev.end.dateTime : ev.start.dateTime);
  if (isNaN(inizio) || isNaN(fine)) return null;
  return {
    id: ev.id, titolo: ev.summary || '(senza titolo)', luogo: ev.location || '',
    tutto, inizio: inizio.getTime(), fine: fine.getTime(), link: ev.htmlLink || ''
  };
}

// Gli eventi (già normalizzati) che toccano il giorno g
export function delGiorno(eventi, g) {
  const a = new Date(g.getFullYear(), g.getMonth(), g.getDate()).getTime();
  const b = new Date(g.getFullYear(), g.getMonth(), g.getDate() + 1).getTime();
  return eventi.filter(e => e.inizio < b && (e.fine > a || (e.fine === e.inizio && e.inizio >= a)))
    .sort((x, y) => (x.tutto === y.tutto ? x.inizio - y.inizio : x.tutto ? -1 : 1));
}

// I prossimi impegni da adesso (quelli in corso compresi), al massimo n, nei prossimi giorni
export function prossimi(eventi, adesso, n = 3, giorni = 7) {
  const t = adesso.getTime(), limite = t + giorni * 86400000;
  const oggiInizio = new Date(adesso.getFullYear(), adesso.getMonth(), adesso.getDate()).getTime();
  return eventi.filter(e => (e.tutto ? e.fine > oggiInizio : e.fine > t) && e.inizio < limite)
    .sort((a, b) => a.inizio - b.inizio).slice(0, n);
}

// Link a Google Calendar per creare un evento quel giorno (alle 9 se non si sceglie l'ora)
export function linkNuovo(g, ora = 9) {
  const p = n => String(n).padStart(2, '0');
  const k = `${g.getFullYear()}${p(g.getMonth() + 1)}${p(g.getDate())}`;
  return `https://calendar.google.com/calendar/r/eventedit?dates=${k}T${p(ora)}0000/${k}T${p(ora + 1)}0000`;
}

/* ---------- Copia sul dispositivo ---------- */
// { aggiornato: ms, da: ms, a: ms, eventi: [...] } : l'intervallo letto per ultimo
export function copia(dep = localStorage) {
  const c = leggi(CHIAVE_COPIA, dep);
  return c && Array.isArray(c.eventi) ? c : { aggiornato: null, eventi: [] };
}
// unisce eventi appena letti per l'intervallo [da, a) con la copia: dentro l'intervallo vince la lettura nuova
export function aggiornaCopia(vecchia, da, a, nuovi) {
  const fuori = vecchia.eventi.filter(e => e.fine <= da || e.inizio >= a);
  // si tengono al massimo 120 giorni attorno a oggi, per non far crescere la copia all'infinito
  const ora = Date.now();
  const eventi = [...fuori, ...nuovi].filter(e => Math.abs(e.inizio - ora) < 120 * 86400000);
  return { aggiornato: ora, eventi };
}

/* ---------- Accesso e lettura ---------- */
export function creaCalendario({ deposito = localStorage } = {}) {
  let attesa = null;
  const accesso = () => leggi(CHIAVE_ACCESSO, deposito);
  const valido = () => { const a = accesso(); return !!a && a.scade > Date.now() + 60000; };

  function caricaLibreria() {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return Promise.resolve();
    return new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => ok();
      s.onerror = () => ko(errore('rete', 'Non riesco a raggiungere Google: controlla la connessione.'));
      document.head.appendChild(s);
    });
  }

  // Va chiamata subito dopo un tocco: il browser apre la finestra di Google solo così.
  async function collega() {
    await caricaLibreria();
    if (attesa) return attesa;
    attesa = new Promise((ok, ko) => {
      const oauth2 = window.google.accounts.oauth2;
      const client = oauth2.initTokenClient({
        client_id: CLIENT_ID, scope: PERMESSO, include_granted_scopes: true,
        callback: r => {
          if (r.error) return ko(errore('negato', 'Google non ha dato il permesso.'));
          if (!oauth2.hasGrantedAllScopes(r, PERMESSO)) return ko(errore('negato', 'Serve il permesso di vedere gli eventi del calendario.'));
          scrivi(CHIAVE_ACCESSO, { token: r.access_token, scade: Date.now() + (Number(r.expires_in) || 3600) * 1000, usato: true }, deposito);
          ok();
        },
        error_callback: e => ko(errore('annullato', e && e.type === 'popup_failed_to_open'
          ? 'Il browser ha bloccato la finestra di Google: consenti i popup per questo sito.' : 'Collegamento annullato.'))
      });
      client.requestAccessToken({ prompt: '' });
    }).finally(() => { attesa = null; });
    return attesa;
  }

  async function eventi(da, a) {
    const s = accesso();
    if (!valido()) throw errore('scaduto', 'Il collegamento al calendario è scaduto.');
    const out = [];
    let pagina = '';
    for (let i = 0; i < 10; i++) {
      const q = new URLSearchParams({ timeMin: new Date(da).toISOString(), timeMax: new Date(a).toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
      if (pagina) q.set('pageToken', pagina);
      let r;
      try { r = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?' + q, { headers: { Authorization: 'Bearer ' + s.token } }); }
      catch (e) { throw errore('rete', 'Google Calendar non risponde: controlla la connessione.'); }
      if (r.status === 401) { scrivi(CHIAVE_ACCESSO, { ...s, scade: 0 }, deposito); throw errore('scaduto', 'Il collegamento al calendario è scaduto.'); }
      if (!r.ok) {
        let motivo = '';
        try { const j = await r.json(); motivo = (j.error && j.error.errors && j.error.errors[0] && j.error.errors[0].reason) || ''; } catch (e) {}
        if (motivo === 'accessNotConfigured') throw errore('api-spenta', 'La Google Calendar API non è attiva nel progetto Google Cloud “Le mie app”.');
        throw errore('calendario', `Google Calendar ha risposto con un errore (${r.status}).`);
      }
      const j = await r.json();
      for (const ev of j.items || []) { const e = normalizza(ev); if (e) out.push(e); }
      pagina = j.nextPageToken || '';
      if (!pagina) break;
    }
    return out;
  }

  return {
    valido,
    // usato = il calendario è già stato collegato almeno una volta (allora si propone "Aggiorna", non "Collega")
    usato: () => !!(accesso() && accesso().usato),
    collega,
    eventi,
    scollega() { scrivi(CHIAVE_ACCESSO, null, deposito); scrivi(CHIAVE_COPIA, null, deposito); }
  };
}
