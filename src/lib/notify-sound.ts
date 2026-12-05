// Chime de alerta del panel vía Web Audio API: sin archivos ni dependencias.
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

/** Desbloquea el audio; debe ejecutarse tras un gesto del usuario (click). */
export function primeAudio() {
  const c = getCtx();
  if (c?.state === 'suspended') void c.resume().catch(() => {});
}

interface Note {
  freq: number;
  at: number;
  dur: number;
}

/** Volumen pico de todos los chimes; subir si se percibe bajo en el dispositivo. */
const PEAK_GAIN = 0.35;

let resuming = false;
let pendingNotes: Note[] | null = null;

function playNotes(c: AudioContext, notes: Note[]) {
  try {
    const start = c.currentTime;
    for (const { freq, at, dur } of notes) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start + at);
      gain.gain.exponentialRampToValueAtTime(PEAK_GAIN, start + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + dur);
      osc.connect(gain).connect(c.destination);
      osc.start(start + at);
      osc.stop(start + at + dur + 0.02);
    }
  } catch {
    // Audio bloqueado por el navegador: el aviso visual sigue funcionando.
  }
}

function playChime(notes: Note[]) {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'running') {
    playNotes(c, notes);
    return;
  }
  // Contexto suspendido (la pestaña aún no tiene gesto del usuario): se pide
  // el desbloqueo y, si el navegador lo concede, suena el último tono
  // pendiente. Un solo intento en vuelo para no acumular reintentos.
  pendingNotes = notes;
  if (resuming) return;
  resuming = true;
  void c
    .resume()
    .then(() => {
      if (pendingNotes && c.state === 'running') playNotes(c, pendingNotes);
    })
    .catch(() => {})
    .finally(() => {
      resuming = false;
      pendingNotes = null;
    });
}

/** Orden nueva: dos tonos ascendentes (880 → 1320 Hz). */
export function playNewOrderChime() {
  playChime([
    { freq: 880, at: 0, dur: 0.12 },
    { freq: 1320, at: 0.14, dur: 0.18 },
  ]);
}

/** Cambio de estado de orden: cue descendente corto (1046 → 784 Hz). */
export function playStatusChime() {
  playChime([
    { freq: 1046, at: 0, dur: 0.1 },
    { freq: 784, at: 0.12, dur: 0.16 },
  ]);
}

let lastDeleteId = '';
let lastDeleteAt = 0;

/** Orden eliminada: dos tonos graves descendentes, distintos del aviso de estado.
    Ignora solo el eco de la misma orden (el clic y el evento realtime). */
export function playDeleteChime(orderId?: string) {
  const now = Date.now();
  if (orderId && orderId === lastDeleteId && now - lastDeleteAt < 1500) return;
  lastDeleteId = orderId ?? '';
  lastDeleteAt = now;
  playChime([
    { freq: 587, at: 0, dur: 0.1 },
    { freq: 349, at: 0.12, dur: 0.22 },
  ]);
}
