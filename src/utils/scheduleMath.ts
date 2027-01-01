// Cálculo de sesiones y márgenes para horarios académicos.
// Regla: 50 min = 1 sesión, sin acumulación (Opción A).

export const SESSION_MINUTES = 50;

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function toHHMM(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export interface SessionMathResult {
  totalMinutes: number;   // salida - entrada
  breakMinutes: number;   // fin - inicio
  classMinutes: number;   // total - break
  sessions: number;       // floor(class / 50)
  marginMinutes: number;  // class - sessions*50
}

export function computeSessions(
  entrada: string,
  salida: string,
  recesoInicio: string,
  recesoFin: string
): SessionMathResult {
  const total = Math.max(0, toMinutes(salida) - toMinutes(entrada));
  const brk = Math.max(0, toMinutes(recesoFin) - toMinutes(recesoInicio));
  const clase = Math.max(0, total - brk);
  const sessions = Math.floor(clase / SESSION_MINUTES);
  const margin = clase - sessions * SESSION_MINUTES;
  return { totalMinutes: total, breakMinutes: brk, classMinutes: clase, sessions, marginMinutes: margin };
}

export function computeSalida(
  entrada: string,
  sessions: number,
  recesoInicio: string,
  recesoFin: string
): string {
  const brk = Math.max(0, toMinutes(recesoFin) - toMinutes(recesoInicio));
  return toHHMM(toMinutes(entrada) + sessions * SESSION_MINUTES + brk);
}
