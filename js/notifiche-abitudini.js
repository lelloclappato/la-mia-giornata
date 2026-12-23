// Le notifiche dell'app Abitudini partono da un piccolo server, che deve sapere quali abitudini hai già fatto.
// Di solito glielo dice l'app: se spunti da qui glielo dice la dashboard, così il promemoria non arriva lo stesso.
// Vale solo dove le notifiche dell'app sono attive (stessa iscrizione, stesso formato di js/notifiche.js dell'app).
import { chiaveGiorno, abitudineFatta } from './modello.js';

const SERVER = 'https://notifiche-abitudini.debartologabriele2005-e41.workers.dev';
const num = n => String(Math.round(n * 100) / 100).replace('.', ',');
let timer = null;

async function invia(d) {
  const l = JSON.parse(localStorage.getItem('abitudini-app-v1-notifiche') || 'null');
  if (!l || !l.attive || !l.id || !('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.getRegistration('../le-mie-abitudini/');
  const iscrizione = reg && reg.pushManager && await reg.pushManager.getSubscription();
  if (!iscrizione) return;
  const con = d.habits.filter(h => h.notifica), oggi = new Date(), ieri = new Date(); ieri.setDate(ieri.getDate() - 1);
  const fatte = Object.fromEntries([oggi, ieri].map(g => [chiaveGiorno(g), con.filter(h => abitudineFatta(d, h, chiaveGiorno(g))).map(h => h.id)]));
  await fetch(SERVER + '/dispositivo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
    id: l.id, iscrizione: iscrizione.toJSON(), fuso: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Rome', fatte,
    promemoria: con.map(h => ({ id: h.id, nome: h.name, giorni: h.days, ...h.notifica,
      testo: h.type === 'qty' ? `Obiettivo: ${num(h.target)} ${h.unit}${['giorno', 'accumula'].includes(h.recupero) ? ' (più quello da recuperare)' : ''}`.replace(/\s+/g, ' ') : 'Non l’hai ancora segnata oggi.' }))
  }) });
}
export function aggiornaNotifiche(d) {
  clearTimeout(timer);
  timer = setTimeout(() => invia(d).catch(() => {}), 2000);
}
