// Horas locales de Guayaquil. La escala corresponde al inicio de cada función.
export function minuteOfDay(time: string) {
  return Number(time.slice(11, 13)) * 60 + Number(time.slice(14, 16));
}

export function hourLabel(minute: number) {
  return [Math.floor(minute / 60) % 24, minute % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export function languageLabel(format: string) {
  if (/subtitulada/i.test(format)) return "SUB";
  if (/doblada|español/i.test(format)) return "ESP";
  return "";
}

export const labelWidth = 84;
const minHourWidth = 100;

export function timeScale(times: string[], now: string, width: number) {
  const minutes = times.map(minuteOfDay);
  const current = minuteOfDay(now);
  const first = minutes.length ? Math.min(...minutes) : current;
  const last = minutes.length ? Math.max(...minutes) : current;
  // Incluye el reloj cuando está cerca, sin dejar horas vacías antes de un estreno.
  const start = Math.floor(
    (first > current + 60 ? first : Math.min(first, current)) / 60,
  );
  const end = Math.floor(last / 60) + 1;
  const hours = Array.from({ length: end - start }, (_, i) => start + i);
  const hourWidth = Math.max(minHourWidth, (width - labelWidth) / hours.length);
  const x = (minute: number) => ((minute - start * 60) / 60) * hourWidth;
  return { hours, hourWidth, width: hours.length * hourWidth + labelWidth, x };
}

// Funciones simultáneas o muy cercanas se apilan dentro de la fila del cine.
export function placeTimes<T extends { time: string }>(
  times: T[],
  x: (minute: number) => number,
) {
  const ends: number[] = [];
  const items = [...times]
    .sort((a, b) => a.time.localeCompare(b.time))
    .map((show) => {
      const left = x(minuteOfDay(show.time));
      const free = ends.findIndex((end) => end <= left);
      const lane = free < 0 ? ends.length : free;
      ends[lane] = left + labelWidth + 5;
      return { show, left, lane };
    });
  return { items, lanes: ends.length };
}
