import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ChartNoAxesColumn,
  Download,
  Eye,
  MousePointerClick,
  Search,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import {
  actions,
  sections,
  byDay,
  dayOffset,
  summarize,
  type GoogleReport,
  type Metrics,
} from "@/lib/city/metrics";
const format = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 1 });
const number = (n: number) => format.format(n);
const short = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const date = (s: string) => short.format(new Date(s + "T00:00:00Z"));
const range = (s: string, e: string) =>
  date(s) + " – " + date(e) + " de " + e.slice(0, 4);
const ga =
  "https://analytics.google.com/analytics/web/#/a399139167p543162108/reports/intelligenthome";
const search =
  "https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Aguayaquil.app&num_of_days=28";

function External({ href, label }: { href: string; label: string }) {
  return (
    <a
      className="link-more text-sm"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label} <ArrowUpRight size={15} />
    </a>
  );
}

function Figures({
  title,
  count,
  change,
  Icon,
}: {
  title: string;
  count: number;
  change?: number;
  Icon: LucideIcon;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
        <Icon className="shrink-0" size={15} />
        {title}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <strong className="text-3xl font-extrabold tracking-tight tabular-nums">
          {number(count)}
        </strong>
        {change !== undefined && (
          <span
            className={
              "rounded-md px-1.5 py-0.5 text-xs font-bold " +
              (change < 0
                ? "bg-orange-100 text-orange-950"
                : "bg-[#d6f4e9] text-[#07594d]")
            }
          >
            {change > 0 ? "+" : ""}
            {number(change)}%
          </span>
        )}
      </div>
    </div>
  );
}

type Pair = [string, number];
function Ranking({ rows, title }: { rows: Pair[]; title: string }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <section className="min-w-0">
      <h3 className="mb-3 text-base font-extrabold">{title}</h3>
      {rows.length ? (
        <ol className="grid gap-3">
          {rows.map(([name, n]) => (
            <li key={name} className="min-w-0 text-sm">
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <span>{name}</span>
                <b className="tabular-nums">{number(n)}</b>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-[var(--sea)]"
                  style={{ width: (100 * n) / max + "%" }}
                />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">
          Aún no hay registros en este período.
        </p>
      )}
    </section>
  );
}

function SearchChart({
  report,
  details,
}: {
  report: GoogleReport["search"];
  details: boolean;
}) {
  const [mode, choose] = useState(0),
    [hover, setHover] = useState<number>();
  const { days, start, end } = report;
  const totals = days.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  const values = days.map((d) => d[mode]);
  const peak = Math.max(...values, 1);
  const step = Math.pow(10, Math.max(0, Math.floor(Math.log10(peak)) - 1));
  const ceiling = 4 * step * Math.ceil(peak / (step * 4));
  const x = (i: number) => (100 * i) / Math.max(1, days.length - 1);
  const y = (v: number) => 100 - (100 * v) / ceiling;
  const line = values
    .map((n, i) => (i === 0 ? "M" : "L") + x(i) + "," + y(n))
    .join(" ");
  const tone = mode ? "#da6537" : "var(--sea)";
  const labels = ["Clics", "Impresiones"];
  return (
    <section className="paper min-w-0 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lg font-extrabold">
          <Search size={19} className="sea" />
          Búsquedas en Google
        </h3>
        <External label="Search Console" href={search} />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{range(start, end)}</p>
      <div className="my-4 flex gap-2">
        {labels.map((label, i) => (
          <button
            key={label}
            className={
              "flex-1 rounded-xl border p-2.5 text-left transition-colors " +
              (i === mode ? "bg-secondary" : "hover:border-[var(--sea)]")
            }
            style={i === mode ? { borderColor: tone } : {}}
            aria-pressed={mode === i}
            onClick={() => choose(i)}
          >
            <span className="block text-xs font-semibold text-muted-foreground">
              {label}
            </span>
            <b className="text-xl tabular-nums sm:text-2xl">
              {number(totals[i])}
            </b>
          </button>
        ))}
      </div>
      <div
        className="relative mb-8 ml-10 mr-3 mt-6 h-36 sm:h-40"
        onPointerLeave={() => setHover(undefined)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setHover(undefined);
        }}
      >
        {[0, 1, 2, 3, 4].map((n) => (
          <span
            aria-hidden
            key={n}
            className="absolute left-0 right-0 border-t border-dashed"
            style={{ top: n * 25 + "%" }}
          >
            <span className="absolute right-[102%] -translate-y-1/2 text-[11px] tabular-nums text-muted-foreground">
              {number((ceiling * (4 - n)) / 4)}
            </span>
          </span>
        ))}
        <svg
          className="absolute inset-0 size-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
        >
          <defs>
            <linearGradient id="search-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={tone} stopOpacity={0.24} />
              <stop offset="100%" stopColor={tone} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <path d={line + "L100,100L0,100Z"} fill="url(#search-fill)" />
          <path
            d={line}
            fill="none"
            stroke={tone}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {[
          0,
          Math.floor(days.length / 3),
          Math.floor((2 * days.length) / 3),
          days.length - 1,
        ].map((i) => (
          <span
            key={i}
            className="absolute top-full mt-2 -translate-x-1/2 whitespace-nowrap text-[11px] text-muted-foreground"
            style={{ left: x(i) + "%" }}
          >
            {date(dayOffset(start, i))}
          </span>
        ))}
        <input
          type="range"
          aria-label={"Consultar " + labels[mode].toLowerCase() + " por día"}
          min={0}
          max={days.length - 1}
          step={1}
          value={hover ?? days.length - 1}
          aria-valuetext={
            date(dayOffset(start, hover ?? days.length - 1)) +
            " · " +
            number(values[hover ?? days.length - 1]) +
            " " +
            labels[mode].toLowerCase()
          }
          onChange={(e) => setHover(Number(e.target.value))}
          onFocus={() => setHover(days.length - 1)}
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            setHover(
              Math.min(
                days.length - 1,
                Math.max(
                  0,
                  Math.round(
                    ((e.clientX - box.left) / box.width) * (days.length - 1),
                  ),
                ),
              ),
            );
          }}
          className="absolute inset-0 size-full cursor-crosshair opacity-0"
        />
        {hover !== undefined && (
          <>
            <span
              className="pointer-events-none absolute inset-y-0 border-l border-dashed border-current opacity-30"
              style={{ left: x(hover) + "%" }}
            />
            <span
              className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
              style={{
                left: x(hover) + "%",
                top: y(values[hover]) + "%",
                background: tone,
              }}
            />
            <span
              className="pointer-events-none absolute -top-4 -translate-x-1/2 whitespace-nowrap rounded-lg bg-primary px-2 py-1 text-xs font-bold text-primary-foreground"
              style={{ left: Math.max(20, Math.min(80, x(hover))) + "%" }}
            >
              {date(dayOffset(start, hover))} · {number(values[hover])}
            </span>
          </>
        )}
      </div>
      <div className="flex flex-wrap justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
        <span>
          CTR medio{" "}
          <b className="text-foreground">
            {totals[1] ? number((100 * totals[0]) / totals[1]) + "%" : "—"}
          </b>
        </span>
        <span>
          Posición media{" "}
          <b className="text-foreground">{number(report.position)}</b>
        </span>
      </div>
      {details && (
        <details className="mt-3 text-sm">
          <summary className="sea cursor-pointer font-bold">
            Ver datos por día
          </summary>
          <table className="mt-2 w-full text-right text-xs tabular-nums">
            <thead>
              <tr>
                <th className="text-left">Fecha</th>
                <th>Clics</th>
                <th>Impresiones</th>
              </tr>
            </thead>
            <tbody>
              {days.map(([a, b], i) => (
                <tr key={i} className="border-t">
                  <td className="py-1.5 text-left">
                    {date(dayOffset(start, i))}
                  </td>
                  <td>{number(a)}</td>
                  <td>{number(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}

export function GoogleCards({
  google,
  more,
}: {
  google: GoogleReport;
  more?: () => void;
}) {
  const a = google.analytics;
  return (
    <>
      <div className="mb-3 mt-6 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-xl font-extrabold">Informes de Google</h2>
        <p className="text-xs text-muted-foreground">
          Informes guardados · Consulta los datos actuales en Google
        </p>
      </div>
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[1.15fr_1fr]">
        <SearchChart report={google.search} details={!more} />
        <section className="paper min-w-0 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-lg font-extrabold">
              <ChartNoAxesColumn size={19} className="sea" />
              Audiencia
            </h3>
            <External href={ga} label="Google Analytics" />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {range(a.start, a.end)}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Figures
              Icon={UsersRound}
              title="Usuarios activos"
              count={a.users}
              change={a.userChange}
            />
            <Figures
              Icon={Eye}
              title="Vistas"
              count={a.views}
              change={a.viewChange}
            />
          </div>
          <p className="mb-4 mt-2 text-xs text-muted-foreground">
            Variación frente a los 7 días anteriores
          </p>
          <div className="border-t pt-4">
            <Ranking
              title="Páginas más vistas"
              rows={a.pages.slice(0, more ? 3 : 7)}
            />
          </div>
          {more && (
            <button className="link-more mt-4 text-sm" onClick={more}>
              Ver todas las métricas <ArrowRight size={15} />
            </button>
          )}
        </section>
        {!more && (
          <div className="paper min-w-0 p-5 xl:col-start-1 xl:row-start-2">
            <Ranking
              title={"Sesiones por canal · " + range(a.start, a.end)}
              rows={a.channels}
            />
          </div>
        )}
      </div>
    </>
  );
}

function ActivityDays({ stats, period }: { stats: Metrics; period: number }) {
  const rows = byDay(stats, period);
  const max = Math.max(...rows.map((d) => d.total), 1);
  return (
    <details className="mt-4 text-sm" open={rows.length <= 7}>
      <summary className="sea cursor-pointer font-bold">
        Actividad por día
      </summary>
      <table className="mt-2 w-full text-right text-xs tabular-nums sm:text-sm">
        <thead>
          <tr>
            <th className="py-1 text-left">Fecha</th>
            <th>Vistas</th>
            <th>Clics a boleterías</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ day, total, outbound }) => (
            <tr className="border-t" key={day}>
              <td className="py-2 text-left">{date(day)}</td>
              <td className="w-2/5">
                <div className="flex items-center justify-end gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                    <span
                      className="block h-full rounded-full bg-[var(--sea)]"
                      style={{ width: (total / max) * 100 + "%" }}
                    />
                  </span>
                  <b className="min-w-8">{number(total)}</b>
                </div>
              </td>
              <td>{number(outbound)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
export function Activity({
  stats,
  more,
}: {
  stats: Metrics;
  more?: () => void;
}) {
  const [period, select] = useState(1);
  const { total, views, clicks, outbound } = summarize(
    stats.daily,
    stats.today,
    period,
  );
  const ranks = (
    counts: Record<string, number>,
    labels: Record<string, string>,
  ): Pair[] =>
    Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => [labels[k], v]);
  const start = dayOffset(stats.today, 1 - period);
  function download() {
    const csv = [
      ["Fecha", "Sección", "Acción", "Cantidad"],
      ...stats.daily
        .filter((r) => r.day >= start)
        .map((r) => [
          r.day,
          sections[r.section],
          r.action === "view" ? "Vista" : actions[r.action],
          r.n,
        ]),
    ]
      .map((row) => row.join(";"))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "guayaquil-" + stats.today + "-" + period + "d.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="paper min-w-0 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <span className="size-2 rounded-full bg-emerald-500" />
          Actividad {more ? "de hoy" : "del sitio"}
        </h2>
        {more ? (
          <button className="link-more text-sm" onClick={more}>
            Ver métricas <ArrowRight size={15} />
          </button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {[1, 7, 28].map((n) => (
              <button
                key={n}
                aria-pressed={period === n}
                className="chip !px-3 !py-2 !text-xs"
                onClick={() => select(n)}
              >
                {n === 1 ? "Hoy" : n + " días"}
              </button>
            ))}
            <button
              onClick={download}
              className="chip !px-3 !py-2 !text-xs"
              disabled={!total && !Object.keys(clicks).length}
            >
              <Download size={15} />
              CSV
            </button>
          </div>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-2 gap-y-4 md:grid-cols-4">
        <Figures title="Vistas públicas" count={total} Icon={Eye} />
        <Figures title="Boleterías" count={outbound} Icon={MousePointerClick} />
        <Figures
          title="Planes buscados"
          count={clicks.today_request ?? 0}
          Icon={Search}
        />
        <Figures
          title="Promociones"
          count={clicks.promo_open ?? 0}
          Icon={ArrowUpRight}
        />
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        Contadores propios desde el {date(stats.since)} de{" "}
        {stats.since.slice(0, 4)}.{" "}
        {start < stats.since ? "Este período tiene cobertura parcial. " : ""}
        Boleterías y promociones cuentan clics. Las compras se completan fuera
        de Guayaquil.app.
      </p>
      {!more && period > 1 && (
        <ActivityDays key={period} stats={stats} period={period} />
      )}
      {!more && (
        <div className="mt-5 grid grid-cols-1 gap-7 border-t pt-4 md:grid-cols-2">
          <Ranking title="Vistas por sección" rows={ranks(views, sections)} />
          <Ranking
            title="Acciones de los visitantes"
            rows={ranks(clicks, actions)}
          />
        </div>
      )}
    </section>
  );
}
