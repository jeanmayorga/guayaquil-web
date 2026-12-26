"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  ImageIcon,
  Link2,
  LoaderCircle,
  MapPin,
  RotateCcw,
  WalletCards,
} from "lucide-react";
import {
  choose,
  optionsByVenue,
  shareLink,
  fits,
  selection,
  studioPath,
  styles,
  venueUrl,
  type Entry,
  type Order,
  type Selection,
} from "@/lib/weekly/model";
import { requestApi } from "../../publicar/client";
import { weeklyReturn } from "@/lib/weekly/return";
import { sessionLabel } from "../../events/sessions";
import { Purchases } from "./Purchases";
import css from "./studio.module.css";
const api = "/api/carteleras";
type Account = {
  signed: boolean;
  verified: boolean;
  enabled: boolean;
  orders: Order[];
};
export function Studio({ catalog }: { catalog: Entry[] }) {
  const options = useMemo(() => optionsByVenue(catalog), [catalog]);
  const venues = options
    .map((o) => o.venue)
    .sort((a, b) => a.localeCompare(b, "es"));
  const [place, setPlace] = useState(options[0]?.venue || "");
  const [draft, setDraft] = useState<Selection>({
    style: "vinilo",
    keys: options[0]?.keys || [],
  });
  const [account, setAccount] = useState<Account>();
  const [notice, setNotice] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [sample, setSample] = useState({
    body: "",
    url: "",
    error: "",
    quote: "",
  });
  const [retry, setRetry] = useState(0);
  const poster = choose(catalog, draft);
  const body = poster ? JSON.stringify(draft) : "";
  const ready = !!sample.url && sample.body === body;
  const entries = poster?.entries || [];
  const rows = catalog.filter((e) => e.venue === place);
  useEffect(() => {
    // Al volver de Google, el borrador sigue en esta pestaña.
    if (new URLSearchParams(location.search).get("volver") === "cartelera")
      history.replaceState(history.state, "", weeklyReturn() || studioPath);
    const params = new URLSearchParams(location.search);
    let active = true;
    const parsed = selection.safeParse({
      style: params.get("estilo") || "vinilo",
      keys: params.getAll("fecha"),
    });
    const selected = parsed.success ? choose(catalog, parsed.data) : null;
    const venue = params.get("sala");
    const returning = params.has("pago");
    if (returning) {
      setNotice(
        params.get("pago") === "cancelado"
          ? "Saliste de PayPhone. Revisa el estado de tu pedido antes de reintentar."
          : "Consulta el estado confirmado en Mis carteleras.",
      );
    }
    if (parsed.success && selected) {
      setPlace(selected.entries[0].venue);
      setDraft(parsed.data);
    } else if (venue && catalog.some((r) => r.venue === venue)) {
      setPlace(venue);
      setDraft({
        style: "vinilo",
        keys: options.find((o) => o.venue === venue)!.keys,
      });
    } else if (params.has("fecha") || venue) {
      setNotice(
        "Esa selección ya no está disponible. Elige un lugar y nuevas fechas.",
      );
      setDraft({ style: "vinilo", keys: [] });
    }
    requestApi<Account>(api)
      .then((a) => {
        if (active) {
          setAccount(a);
          if (returning || location.hash === "#pedidos")
            requestAnimationFrame(() =>
              document.getElementById("pedidos")?.scrollIntoView(),
            );
        }
      })
      .catch((e) => {
        if (active) setMessage(e.message);
      });
    return () => {
      active = false;
    };
  }, [catalog, options]);
  useEffect(() => {
    if (!body) return;
    const ctrl = new AbortController();
    let url = "";
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(api + "/muestra", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          signal: ctrl.signal,
        });
        if (!response.ok) throw Error((await response.json()).error);
        const quote = response.headers.get("X-Cartelera");
        if (!quote)
          throw Error("Actualiza la página y vuelve a generar la muestra.");
        const file = await response.blob();
        if (ctrl.signal.aborted) return;
        url = URL.createObjectURL(file);
        setSample({ url, body, quote, error: "" });
      } catch (e) {
        if (!ctrl.signal.aborted)
          setSample({
            url: "",
            quote: "",
            body,
            error:
              e instanceof Error ? e.message : "Reintenta la vista previa.",
          });
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [body, retry]);
  function change(d: Selection) {
    if (JSON.stringify(d) !== body)
      setSample({ body: "", url: "", error: "", quote: "" });
    setNotice("");
    setDraft(d);
    if (account) setMessage("");
    setConsent(false);
    window.history.replaceState(
      null,
      "",
      d.keys.length ? shareLink(d) : studioPath,
    );
  }
  function remember() {
    try {
      sessionStorage.setItem("weekly-return", shareLink(draft));
    } catch {}
  }
  async function buy() {
    if (!ready || busy || !consent) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await requestApi<{ url?: string; status?: string }>(api, {
        action: "buy",
        quote: sample.quote,
        ...draft,
        consent,
      });
      if (result.url) {
        location.assign(result.url);
        return;
      }
      if (result.status === "paid")
        location.replace(studioPath + "?pago=paid#pedidos");
    } catch (e) {
      setMessage((e as Error).message);
      setBusy(false);
    }
  }
  const existing = account?.orders.find(
    (o) =>
      o.status !== "failed" &&
      o.poster.style === draft.style &&
      o.poster.entries
        .map((x) => x.key)
        .sort()
        .join() === [...draft.keys].sort().join(),
  );
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link className="link-more" href="/negocios">
          <ArrowLeft size={16} /> Negocios
        </Link>
        <a className="chip" href="#pedidos">
          <WalletCards size={16} /> Mis carteleras
        </a>
      </div>
      {notice && (
        <p role="status" className="mb-4 rounded-xl bg-secondary p-4">
          {notice}
        </p>
      )}
      {venues.length > 0 ? (
        <div className={css.studio}>
          <section className={css.builder}>
            <div className="mb-6">
              <p className="eyebrow">Para locales y organizadores</p>
              <h1 className="mt-3 text-balance text-4xl sm:text-5xl">
                Tu cartelera semanal
              </h1>
              <p className="mt-3 max-w-xl text-muted-foreground">
                Elige hasta cuatro funciones en siete días. La muestra es
                gratis. Por <strong>$15</strong> recibes una historia para
                Instagram y un PDF con enlaces para WhatsApp.
              </p>
            </div>
            <label
              className="mb-2 flex items-center gap-2 font-bold"
              htmlFor="weekly-venue"
            >
              <MapPin size={17} className="sea" /> Lugar
            </label>
            <select
              id="weekly-venue"
              className="field-input text-base"
              value={place}
              disabled={busy}
              onChange={(e) => {
                const v = e.target.value;
                setPlace(v);
                change({
                  ...draft,
                  keys: options.find((o) => o.venue === v)!.keys,
                });
              }}
            >
              {venues.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <div className="my-3 flex flex-wrap justify-between gap-2 text-sm">
              <Link className="sea font-bold hover:underline" href="/publicar">
                ¿Falta una fecha? Publica tu evento
              </Link>
              <a
                className="inline-flex items-center gap-1 font-semibold"
                href={venueUrl(place)}
                target="_blank"
                rel="noopener"
              >
                Ver agenda <ExternalLink size={14} />
              </a>
            </div>
            <fieldset className="mt-6 min-w-0" disabled={busy}>
              <legend className="sr-only">Seleccionar funciones</legend>
              <div className="mb-2 flex items-center justify-between gap-3">
                <strong>Funciones · {entries.length}/4</strong>
                <button
                  className="sea inline-flex items-center gap-1.5 text-sm font-bold"
                  onClick={() => change({ ...draft, keys: [] })}
                >
                  <RotateCcw size={14} />
                  Limpiar
                </button>
              </div>
              <div className={css.rows}>
                {rows.map((e) => {
                  const checked = draft.keys.includes(e.key),
                    allowed = checked || fits(entries, e);
                  return (
                    <label
                      key={e.key}
                      className={css.event}
                      data-checked={checked}
                    >
                      <input
                        type="checkbox"
                        className="size-5 shrink-0 accent-[var(--sea)]"
                        checked={checked}
                        disabled={!allowed}
                        onChange={() =>
                          change({
                            ...draft,
                            keys: checked
                              ? draft.keys.filter((k) => k !== e.key)
                              : [...draft.keys, e.key],
                          })
                        }
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                          {sessionLabel(e.at)}
                        </span>
                        <span className="mt-0.5 block break-words font-bold leading-snug">
                          {e.name}
                        </span>
                      </span>
                      <span className="max-w-[33%] text-right text-xs font-semibold sm:text-sm">
                        {e.price}
                      </span>
                    </label>
                  );
                })}
              </div>
              {rows.some(
                (r) => !draft.keys.includes(r.key) && !fits(entries, r),
              ) && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Para cambiar de semana, limpia las fechas y selecciona la
                  nueva función.
                </p>
              )}
            </fieldset>
            <fieldset className="mt-5 min-w-0" disabled={busy}>
              <legend className="mb-2 font-bold">Diseño</legend>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(styles) as Selection["style"][]).map((k) => (
                  <button
                    key={k}
                    className="chip"
                    aria-pressed={draft.style === k}
                    onClick={() => change({ ...draft, style: k })}
                  >
                    <span
                      className="size-5 rounded-full border border-white/40"
                      style={{
                        background:
                          "linear-gradient(130deg," +
                          styles[k].base +
                          " 59%," +
                          styles[k].light +
                          " 60%)",
                      }}
                    />
                    {styles[k].name}
                  </button>
                ))}
              </div>
            </fieldset>
          </section>
          <aside className={css.proof}>
            <div className={css.frame}>
              {ready ? (
                <Image
                  className="rounded-xl shadow-2xl"
                  unoptimized
                  width={540}
                  height={960}
                  alt={"Muestra de la cartelera de " + place}
                  src={sample.url}
                />
              ) : (
                <div
                  className="grid aspect-[9/16] place-items-center px-5 text-center"
                  role="status"
                >
                  {!body ? (
                    "Selecciona al menos una función."
                  ) : sample.body === body && sample.error ? (
                    <div>
                      {sample.error}
                      <button
                        className="pill mt-3"
                        onClick={() => {
                          setSample({
                            url: "",
                            body: "",
                            error: "",
                            quote: "",
                          });
                          setRetry((x) => x + 1);
                        }}
                      >
                        Reintentar
                      </button>
                    </div>
                  ) : (
                    <LoaderCircle
                      className="animate-spin"
                      aria-label="Preparando muestra"
                    />
                  )}
                </div>
              )}
            </div>
            {ready && (
              <div className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm font-bold">
                <a
                  className="inline-flex items-center gap-1"
                  href={sample.url}
                  download="muestra-guayaquil.png"
                >
                  <Download size={16} /> Descargar muestra
                </a>
                <button
                  className="inline-flex items-center gap-1"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        location.origin + shareLink(draft),
                      );
                      setMessage("Enlace a la muestra copiado.");
                    } catch {
                      setMessage(
                        "Copia el enlace desde la barra del navegador.",
                      );
                    }
                  }}
                >
                  <Link2 size={16} />
                  Copiar enlace
                </button>
              </div>
            )}
          </aside>
          <section className={css.checkout}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl">Cartelera sin marca de agua</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Pago único en USD · Sin suscripción
                </p>
              </div>
              <strong className="display shrink-0 text-4xl">$15</strong>
            </div>
            <ul className="my-4 grid gap-2 text-sm font-medium">
              <li>
                <ImageIcon size={17} />
                Historia para Instagram de 1080 × 1920 px
              </li>
              <li>
                <FileText size={17} />
                PDF para WhatsApp con enlaces a entradas o fichas
              </li>
              <li>
                <Check size={17} />
                Enlace a tu agenda y una corrección de horario
              </li>
            </ul>
            {existing?.status === "paid" ? (
              <a href="#pedidos" className="pill">
                Ver mi compra
              </a>
            ) : account?.signed && !account.verified ? (
              <Link
                href="/cuenta?volver=cartelera"
                onClick={remember}
                className="pill"
              >
                Confirmar correo
              </Link>
            ) : account?.enabled && account.signed ? (
              <>
                <label className="mb-4 flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 size-4 shrink-0 accent-[var(--sea)]"
                  />
                  <span>
                    Represento al local u organizador, revisé las fechas y
                    acepto los{" "}
                    <Link
                      target="_blank"
                      className="underline"
                      href="/terminos"
                    >
                      términos
                    </Link>
                    .
                  </span>
                </label>
                <button
                  className="pill w-full disabled:opacity-50"
                  disabled={!ready || !consent || busy}
                  onClick={buy}
                >
                  <CreditCard size={18} />
                  {busy
                    ? "Abriendo PayPhone…"
                    : existing
                      ? "Continuar pago de $15"
                      : "Pagar $15 con tarjeta"}
                </button>
              </>
            ) : account?.enabled ? (
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  className="pill"
                  onClick={remember}
                  href="/login?volver=cartelera"
                >
                  Iniciar sesión para comprar
                </Link>
                <Link
                  onClick={remember}
                  className="link-more"
                  href="/login?registro=1&volver=cartelera"
                >
                  Crear cuenta
                </Link>
              </div>
            ) : account ? (
              <>
                <p className="mb-3 text-sm">
                  Los pagos en línea aún no están disponibles. Puedes solicitar
                  la cartelera al equipo sin cargo inicial.
                </p>
                {ready && (
                  <a
                    className="pill"
                    href={
                      "mailto:jpmayorga@outlook.com?subject=" +
                      encodeURIComponent("Cartelera semanal de " + place) +
                      "&body=" +
                      encodeURIComponent(
                        "Me interesa comprar esta cartelera por $15.\n" +
                          location.origin +
                          shareLink(draft),
                      )
                    }
                  >
                    Solicitar por correo
                  </a>
                )}
              </>
            ) : !message ? (
              <p>Consultando disponibilidad…</p>
            ) : (
              <button className="chip" onClick={() => location.reload()}>
                Volver a consultar
              </button>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              La compra incluye los archivos digitales. Las entradas se compran
              aparte. La corrección cambia los archivos descargables, sin
              modificar la agenda pública.
            </p>
            {message && (
              <p role="status" className="mt-2 text-sm font-semibold">
                {message}
              </p>
            )}
          </section>
        </div>
      ) : (
        <p className="paper p-6">
          Aún no hay funciones disponibles.{" "}
          <Link className="link-more" href="/publicar">
            Publica un evento
          </Link>
        </p>
      )}
      <div className="mt-10 scroll-mt-6" id="pedidos">
        {!account && message && !venues.length && <p role="alert">{message}</p>}
        <h2 className="section-title mb-4">Mis carteleras</h2>
        {account?.signed ? (
          <Purchases
            orders={account.orders}
            reload={async () => setAccount(await requestApi<Account>(api))}
          />
        ) : (
          <Link
            className="link-more"
            href="/login?volver=cartelera"
            onClick={remember}
          >
            Inicia sesión para ver tus pedidos y descargas
          </Link>
        )}
      </div>
    </div>
  );
}
