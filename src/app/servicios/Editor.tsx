"use client";
import { useState } from "react";
import { styles } from "@/lib/weekly/model";
import type { Config, Plan } from "@/lib/shop/services";
export const defaults: Record<Plan, Config> = {
  menu: {
    kind: "menu",
    phone: "",
    intro: "",
    items: [
      { name: "", category: "Platos", info: "", cents: 0, available: true },
    ],
  },
  booking: {
    kind: "booking",
    intro: "",
    days: [1, 2, 3, 4, 5, 6, 7],
    times: ["12:00", "14:00", "19:00"],
    capacity: 12,
    closed: [],
  },
  profile: { kind: "profile", name: "", bio: "", phone: "", theme: "vinilo" },
};
export const example: Record<Plan, Config> = {
  menu: {
    kind: "menu",
    intro: "Cocina de mercado junto al río",
    phone: "",
    items: [
      {
        name: "Ceviche de camarón",
        category: "De la costa",
        info: "Con chifles y limón sutil",
        cents: 850,
        available: true,
      },
      {
        name: "Arroz marinero",
        category: "De la costa",
        info: "Pesca del día y maduro",
        cents: 1050,
        available: true,
      },
      {
        name: "Limonada de coco",
        category: "Bebidas",
        info: "Vaso grande",
        cents: 300,
        available: true,
      },
    ],
  },
  profile: {
    kind: "profile",
    name: "Patio del Río",
    bio: "Música y teatro en un pequeño escenario de Guayaquil.",
    theme: "vinilo",
    phone: "",
  },
  booking: defaults.booking,
};
function Price({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const [n, set] = useState(value ? (value / 100).toFixed(2) : "");
  return (
    <label>
      Precio USD
      <input
        className="field-input"
        required
        inputMode="decimal"
        pattern="[0-9]{1,4}([.,][0-9]{1,2})?"
        placeholder="8,50"
        value={n}
        onChange={(e) => {
          const s = e.target.value;
          set(s);
          onChange(Math.round(Number(s.replace(",", ".")) * 100) || 0);
        }}
      />
    </label>
  );
}
export function Editor({
  c,
  set,
  published,
}: {
  published?: boolean;
  c: Config;
  set: (v: Config) => void;
}) {
  const [extra, add] = useState(""),
    [closed, skip] = useState("");
  const [ids, keys] = useState(() => Array.from({ length: 80 }, (_, i) => i));
  const contact = c.kind !== "booking" && (
    <label>
      WhatsApp {c.kind === "profile" ? "público (opcional)" : "para pedidos"}
      <input
        className="field-input"
        type="tel"
        required={c.kind === "menu"}
        maxLength={18}
        placeholder="09XXXXXXXX"
        value={c.phone}
        onChange={(e) => set({ ...c, phone: e.target.value })}
      />
    </label>
  );
  if (c.kind === "profile")
    return (
      <>
        <label>
          Nombre público
          <input
            className="field-input"
            value={c.name}
            required
            minLength={2}
            maxLength={70}
            onChange={(e) => set({ ...c, name: e.target.value })}
          />
        </label>
        {!published && (
          <label>
            Enlace del organizador (opcional)
            <input
              className="field-input"
              value={c.handle ?? ""}
              maxLength={40}
              placeholder="mi-productora"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              onChange={(e) => set({ ...c, handle: e.target.value })}
            />
            <small>
              Usa minúsculas, números y guiones. Al publicar se reservará
              también tu perfil @. Si el nombre está ocupado, añadiremos un
              número.
            </small>
          </label>
        )}
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            checked={!!c.linkProfiles}
            onChange={(e) => set({ ...c, linkProfiles: e.target.checked })}
          />
          Mostrar los locales de mi cuenta que también tengan esta opción activa
          y enlazar mi agenda desde sus fichas.
        </label>
        <label>
          Presentación
          <textarea
            className="field-input py-3"
            value={c.bio}
            rows={3}
            minLength={5}
            maxLength={350}
            required
            onChange={(e) => set({ ...c, bio: e.target.value })}
          />
        </label>
        {contact}
        <div className="flex flex-wrap gap-2">
          {(Object.keys(styles) as (typeof c.theme)[]).map((s) => (
            <button
              className="chip"
              type="button"
              key={s}
              aria-pressed={s === c.theme}
              style={
                s === c.theme
                  ? { color: styles[s].light, background: styles[s].base }
                  : {}
              }
              onClick={() => set({ ...c, theme: s })}
            >
              {styles[s].name}
            </button>
          ))}
        </div>
      </>
    );
  const intro = (
    <label>
      {c.kind === "menu"
        ? "Descripción de la carta"
        : "Dirección e indicaciones"}
      <input
        className="field-input"
        value={c.intro}
        maxLength={150}
        placeholder={
          c.kind === "menu"
            ? "Especialidades, horarios…"
            : "Sector, calle y referencia"
        }
        onChange={(e) => set({ ...c, intro: e.target.value })}
      />
    </label>
  );
  if (c.kind === "menu") {
    const patch = (i: number, fields: Partial<(typeof c.items)[number]>) =>
      set({
        ...c,
        items: c.items.map((r, j) => (j === i ? { ...r, ...fields } : r)),
      });
    return (
      <>
        {contact}
        {intro}
        <p className="text-sm text-muted-foreground">
          Agrega hasta 80 productos. Usa la misma categoría para agruparlos.
        </p>
        {c.items.map((row, i) => (
          <fieldset
            key={ids[i]}
            className="grid min-w-0 gap-3 rounded-2xl bg-secondary p-4 text-sm"
          >
            <div className="flex justify-between">
              <b>Producto {i + 1}</b>
              {c.items.length > 1 && (
                <button
                  type="button"
                  className="underline"
                  onClick={() => {
                    set({ ...c, items: c.items.filter((_, j) => j !== i) });
                    keys([...ids.filter((_, j) => j !== i), ids[i]]);
                  }}
                >
                  Quitar
                </button>
              )}
            </div>
            <label>
              Nombre
              <input
                className="field-input"
                required
                value={row.name}
                minLength={2}
                maxLength={65}
                onChange={(e) => patch(i, { name: e.target.value })}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label>
                Categoría
                <input
                  className="field-input"
                  value={row.category}
                  required
                  maxLength={35}
                  onChange={(e) => patch(i, { category: e.target.value })}
                />
              </label>
              <Price
                value={row.cents}
                onChange={(cents) => patch(i, { cents })}
              />
            </div>
            <label>
              Descripción opcional
              <input
                className="field-input"
                value={row.info}
                maxLength={125}
                onChange={(e) => patch(i, { info: e.target.value })}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={row.available}
                onChange={(e) => patch(i, { available: e.target.checked })}
              />{" "}
              Disponible para pedir
            </label>
          </fieldset>
        ))}
        {c.items.length < 80 && (
          <button
            className="chip"
            type="button"
            onClick={() =>
              set({
                ...c,
                items: [
                  ...c.items,
                  {
                    name: "",
                    category: c.items.at(-1)!.category,
                    cents: 0,
                    available: true,
                    info: "",
                  },
                ],
              })
            }
          >
            + Agregar producto
          </button>
        )}
      </>
    );
  }
  return (
    <>
      {intro}
      <label>
        Personas por turno
        <input
          className="field-input"
          required
          type="number"
          min={1}
          max={200}
          value={c.capacity || ""}
          onChange={(e) =>
            set({
              ...c,
              capacity: Math.min(200, Math.max(0, Math.floor(+e.target.value))),
            })
          }
        />
      </label>
      <div>
        <b>Días de atención</b>
        <div className="mt-2 flex flex-wrap gap-2">
          {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((label, i) => {
            const n = i + 1,
              yes = c.days.includes(n);
            return (
              <button
                key={label}
                aria-pressed={yes}
                className={yes ? "pill" : "chip"}
                type="button"
                onClick={() =>
                  set({
                    ...c,
                    days: yes ? c.days.filter((d) => d !== n) : [...c.days, n],
                  })
                }
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <b>Horarios de inicio</b>
        <p className="my-2 text-sm">
          Cada turno tiene su propio cupo. Deja tiempo entre turnos para atender
          las mesas. Toca una hora para quitarla.
        </p>
        <div className="mb-3 flex flex-wrap gap-2">
          {c.times.map((t) => (
            <button
              key={t}
              type="button"
              className="chip"
              onClick={() =>
                set({ ...c, times: c.times.filter((v) => v !== t) })
              }
            >
              {t} ×
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            aria-label="Nuevo horario"
            type="time"
            className="field-input flex-1"
            value={extra}
            onChange={(e) => add(e.target.value)}
          />
          <button
            className="chip"
            type="button"
            disabled={!extra || c.times.includes(extra) || c.times.length >= 24}
            onClick={() => {
              set({ ...c, times: [...c.times, extra].sort() });
              add("");
            }}
          >
            Añadir turno
          </button>
        </div>
      </div>
      <div>
        <b>Fechas de cierre</b>
        <div className="my-2 flex flex-wrap gap-2">
          {c.closed.map((d) => (
            <button
              key={d}
              type="button"
              className="chip"
              onClick={() =>
                set({ ...c, closed: c.closed.filter((v) => v !== d) })
              }
            >
              {d} ×
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            aria-label="Fecha de cierre"
            type="date"
            className="field-input flex-1"
            value={closed}
            onChange={(e) => skip(e.target.value)}
          />
          <button
            className="chip"
            type="button"
            disabled={
              !closed || c.closed.includes(closed) || c.closed.length >= 60
            }
            onClick={() => {
              set({ ...c, closed: [...c.closed, closed].sort() });
              skip("");
            }}
          >
            Cerrar día
          </button>
        </div>
      </div>
      <p className="text-sm">
        Los cambios no cancelan reservas confirmadas. Máximo 20 personas por
        reserva. Horarios de Guayaquil, con al menos 15 minutos de anticipación
        y dentro del período pagado.
      </p>
    </>
  );
}
