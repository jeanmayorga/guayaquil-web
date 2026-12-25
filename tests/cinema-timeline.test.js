import { expect, test } from "bun:test";
import {
  hourLabel,
  labelWidth,
  languageLabel,
  minuteOfDay,
  placeTimes,
  timeScale,
} from "../src/lib/city/cinema-timeline";

const time = (hm) => "2026-12-12T" + hm + ":00";

test("la escala usa la misma hora local para todos los cines y deja espacio al final", () => {
  const times = ["22:59", "17:45", "20:15"].map(time);
  const wide = timeScale(times, time("17:12"), 1100);
  expect(wide.hours).toEqual([17, 18, 19, 20, 21, 22]);
  expect(wide.width).toBe(1100);
  expect(wide.x(17 * 60)).toBe(0);
  expect(wide.x(17 * 60 + 30)).toBeCloseTo(wide.hourWidth / 2);
  const small = timeScale(times, time("09:00"), 220);
  expect(small.hours[0]).toBe(17);
  expect(small.width).toBeGreaterThan(220);
  for (const scale of [wide, small]) {
    expect(scale.x(22 * 60 + 59) + labelWidth).toBeLessThanOrEqual(scale.width);
  }
});

test("las funciones cercanas y simultáneas quedan separadas incluso al cambiar de ancho", () => {
  const sessions = ["17:15", "17:00", "17:15", "18:00", "18:20"].map(
    (hm, id) => ({ time: time(hm), id }),
  );
  for (const width of [180, 1000]) {
    const scale = timeScale(
      sessions.map((s) => s.time),
      time("17:00"),
      width,
    );
    const { items, lanes } = placeTimes(sessions, scale.x);
    expect(lanes).toBe(width === 180 ? 3 : 2);
    expect(items.map((i) => i.show.id)).toEqual([1, 0, 2, 3, 4]);
    for (const [i, a] of items.entries()) {
      for (const b of items.slice(i + 1)) {
        if (a.lane === b.lane)
          expect(a.left + labelWidth).toBeLessThanOrEqual(b.left);
      }
    }
  }
});

test("todo el día conserva horas anteriores y calcula el final pasada la medianoche", () => {
  const day = timeScale([time("11:00"), time("23:40")], time("21:30"), 300);
  expect(day.hours[0]).toBe(11);
  expect(day.hours.at(-1)).toBe(23);
  expect(hourLabel(minuteOfDay(time("23:40")) + 120)).toBe("01:40");
  expect(hourLabel(minuteOfDay(time("22:10")) + 110)).toBe("00:00");
});

test("los formatos de ambas cadenas comparten leyenda sin adivinar el idioma", () => {
  expect(languageLabel("2D · Español · MCX")).toBe("ESP");
  expect(languageLabel("2D · Doblada · VIP")).toBe("ESP");
  expect(languageLabel("2D · Subtitulada · IMAX")).toBe("SUB");
  expect(languageLabel("4D")).toBe("");
});
