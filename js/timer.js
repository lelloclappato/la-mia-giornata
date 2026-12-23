// IL TIMER DELLO STUDIO: pomodoro (concentrazione, pausa, pausa lunga) oppure cronometro libero.
// Non conta i secondi: ricorda quando è partito. Così resta giusto anche se la pagina si addormenta,
// si ricarica o si chiude; se il tempo finisce a pagina chiusa, la sessione si registra alla riapertura.
//
// stato = { modo: 'pomodoro' | 'libera', fase: 'lavoro' | 'pausa' | 'lunga', giro: pomodori fatti nel ciclo,
//           primo: ms del primo avvio di questa fase | null, da: ms dell'ultimo avvio | null (null = fermo),
//           passato: ms contati prima di "da", materiaId, compitoId }
export const CHIAVE = 'giornata-timer';
export const nuovo = () => ({ modo: 'pomodoro', fase: 'lavoro', giro: 0, primo: null, da: null, passato: 0, materiaId: '', compitoId: '' });

export const durataFase = (t, studio) => (t.modo === 'libera' ? Infinity : Math.max(1, studio[t.fase]) * 60000);
export const trascorso = (t, ora) => t.passato + (t.da === null ? 0 : Math.max(0, ora - t.da));
export const resto = (t, studio, ora) => Math.max(0, durataFase(t, studio) - trascorso(t, ora));

export const avvia = (t, ora) => (t.da !== null ? t : { ...t, da: ora, primo: t.primo ?? ora });
export const pausa = (t, ora) => (t.da === null ? t : { ...t, passato: trascorso(t, ora), da: null });

// Il passaggio alla fase dopo. contata = la concentrazione è arrivata in fondo.
export function faseDopo(t, studio, contata) {
  if (t.modo === 'libera') return { ...t, primo: null, da: null, passato: 0 };
  const giro = t.fase === 'lavoro' ? t.giro + (contata ? 1 : 0) : t.fase === 'lunga' ? 0 : t.giro;
  const fase = t.fase !== 'lavoro' ? 'lavoro' : contata && giro % studio.ogni === 0 ? 'lunga' : 'pausa';
  return { ...t, giro, fase, primo: null, da: null, passato: 0 };
}
// La sessione da registrare per la fase in corso (null per le pause o sotto il minuto)
export function sessioneDi(t, studio, ora, chiave) {
  if (t.fase !== 'lavoro' || t.primo === null) return null;
  const ms = Math.min(trascorso(t, ora), durataFase(t, studio)), minuti = Math.round(ms / 60000);
  if (ms < 60000) return null;
  const fine = t.da === null ? ora : t.da + (ms - t.passato);
  // l'id dipende dall'avvio: se due finestre registrano la stessa sessione, resta una sola
  return { id: 's' + t.primo.toString(36), giorno: chiave(new Date(t.primo)), inizio: t.primo, fine, minuti, materiaId: t.materiaId || '', compitoId: t.compitoId || '', tipo: t.modo === 'libera' ? 'libera' : 'pomodoro', intera: t.modo === 'pomodoro' && ms >= durataFase(t, studio), nota: '' };
}
