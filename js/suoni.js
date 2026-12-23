// SUONI: il rintocco di fine sessione e il sottofondo per concentrarsi, creati dal browser (nessun file da scaricare).
let ctx = null, fondo = null;
// Il browser lascia suonare solo dopo un tocco: va chiamata quando si avvia il timer.
export function prepara() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  if (!ctx) ctx = new C();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function rintocco() {
  if (!prepara()) return;
  [[523.25, 0], [659.25, .18], [783.99, .36]].forEach(([f, t]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), da = ctx.currentTime + t;
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, da); g.gain.linearRampToValueAtTime(.18, da + .02); g.gain.exponentialRampToValueAtTime(.0001, da + 1.4);
    o.connect(g).connect(ctx.destination); o.start(da); o.stop(da + 1.5);
  });
}
export const SOTTOFONDI = [['', 'Nessuno'], ['pioggia', 'Pioggia'], ['marrone', 'Rumore profondo'], ['bianco', 'Rumore bianco']];
function rumore(tipo) {
  const n = ctx.sampleRate * 6, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const x = b.getChannelData(c);
    let basso = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (tipo === 'marrone') { basso = (basso + .02 * w) / 1.02; x[i] = basso * 3.2; }
      else if (tipo === 'pioggia') { basso = (basso + .12 * w) / 1.12; x[i] = basso * .9 + (Math.random() < .0009 ? w * .5 : 0); }
      else x[i] = w * .35;
    }
    // le due estremità si sovrappongono, così la ripetizione non fa "clic"
    const m = Math.floor(ctx.sampleRate * .25);
    for (let i = 0; i < m; i++) x[i] = x[i] * (i / m) + x[n - m + i] * (1 - i / m);
  }
  return b;
}
export function sottofondo(tipo) {
  if (fondo && fondo.tipo === tipo) return;
  if (fondo) { const f = fondo; fondo = null; f.g.gain.setTargetAtTime(0, ctx.currentTime, .25); setTimeout(() => f.s.stop(), 1200); }
  if (!tipo || !prepara()) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(), l = ctx.createBiquadFilter();
  s.buffer = rumore(tipo); s.loop = true; s.loopEnd = 5.75;
  l.type = 'lowpass'; l.frequency.value = tipo === 'marrone' ? 500 : tipo === 'pioggia' ? 5200 : 9000;
  g.gain.value = 0; g.gain.setTargetAtTime(.32, ctx.currentTime, .6);
  s.connect(l).connect(g).connect(ctx.destination); s.start();
  fondo = { tipo, s, g };
}
