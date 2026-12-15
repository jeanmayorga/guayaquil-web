"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, Copy } from "lucide-react";
import { useShop } from "@/lib/shop/client";
import { type Shop, formatDate } from "@/lib/shop/model";
import {
  cellphone,
  serviceBuy,
  slugs,
  type Config,
  type Plan,
  type Owned,
  type Desk,
  type Booking,
} from "@/lib/shop/services";
import { Pay, SignIn } from "../espacios/Pay";
import { Showcase } from "./Showcase";
import { Editor, defaults, example } from "./Editor";
import { service } from "./request";

function PublicLink({ page }: { page: Owned }) {
  const path = page.publicPath ?? "/s/" + page.id;
  const url = "https://www.guayaquil.app" + path;
  const [src, set] = useState(""),
    [msg, say] = useState("");
  useEffect(() => {
    QRCode.toDataURL(url, { width: 1024, margin: 4 })
      .then(set)
      .catch(() => say("Intenta descargar el QR de nuevo."));
  }, [url]);
  return (
    <div className="flex flex-wrap items-center gap-5">
      {src && (
        <a
          href={src}
          download={"guayaquil-" + page.product + ".png"}
          aria-label="Descargar código QR"
          className="size-32 rounded-xl bg-cover"
          style={{ backgroundImage: "url(" + src + ")" }}
        />
      )}
      <div className="min-w-0 flex-1 basis-52">
        <p className="mb-2 break-all text-sm">{url}</p>
        {page.handle && (
          <Link className="link-more mb-2" href={page.handle}>
            guayaquil.app{page.handle}
          </Link>
        )}
        <div className="flex flex-wrap gap-2">
          <a className="pill" href={path} target="_blank" rel="noopener">
            Abrir página ↗
          </a>
          <button
            type="button"
            className="chip"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                say("Enlace copiado.");
              } catch {
                say("Selecciona el enlace para copiarlo.");
              }
            }}
          >
            <Copy size={15} /> Copiar
          </button>
          {src && (
            <a
              className="chip"
              download={"guayaquil-" + page.product + ".png"}
              href={src}
            >
              <Download size={16} /> Descargar QR
            </a>
          )}
        </div>
        {msg && <small role="status">{msg}</small>}
      </div>
    </div>
  );
}
function Bookings({
  page,
  act,
  busy,
}: {
  page: Owned;
  act: (action: object) => Promise<void>;
  busy: boolean;
}) {
  const [filter, set] = useState(""),
    [date, when] = useState("");
  const rows = page.bookings.filter(
    (b) =>
      (b.name + " " + b.phone + " " + b.id.slice(0, 8))
        .toLowerCase()
        .includes(filter.toLowerCase()) && b.seat_time.startsWith(date),
  );
  function cancel(b: Booking) {
    if (
      window.confirm(
        "¿Cancelar la reserva de " + b.name + "? Avísale también por WhatsApp.",
      )
    )
      void act({ action: "status", booking: b.id, status: "cancelled" });
  }
  return (
    <section className="paper my-5 min-w-0 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">Reservas y clientes</h2>
        <button
          disabled={busy}
          type="button"
          className="chip"
          onClick={() => act({})}
        >
          Actualizar
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          className="field-input"
          type="search"
          placeholder="Nombre, teléfono o referencia"
          aria-label="Buscar cliente"
          value={filter}
          onChange={(e) => set(e.target.value)}
        />
        <input
          aria-label="Filtrar por fecha"
          className="field-input"
          type="date"
          value={date}
          onChange={(e) => when(e.target.value)}
        />
      </div>
      <p className="my-3 text-sm">
        {rows.length} reservas ·{" "}
        {rows
          .filter((b) => b.status !== "cancelled")
          .reduce((n, b) => n + b.guests, 0)}{" "}
        comensales
      </p>
      <div className="max-h-[520px] overflow-y-auto">
        {rows.map((b) => {
          const at = b.seat_time.slice(0, 16),
            time = Date.parse(at + ":00-05:00");
          return (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-3 border-t py-4"
            >
              <div className="min-w-0 break-words">
                <b>
                  {formatDate(at)} · {b.guests} personas
                </b>
                <p>
                  {b.name} · {b.id.slice(0, 8).toUpperCase()}
                </p>
                <a
                  target="_blank"
                  rel="noopener"
                  className="link-more text-sm"
                  href={"https://wa.me/" + b.phone}
                >
                  WhatsApp +{b.phone} ↗
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <b>
                  {
                    {
                      attended: "Atendida",
                      confirmed: "Confirmada",
                      cancelled: "Cancelada",
                    }[b.status]
                  }
                </b>
                {b.status === "confirmed" && (
                  <>
                    {time <= Date.now() + 3600000 && (
                      <button
                        className="chip"
                        disabled={busy}
                        onClick={() =>
                          act({
                            action: "status",
                            booking: b.id,
                            status: "attended",
                          })
                        }
                      >
                        Marcar asistencia
                      </button>
                    )}
                    <button
                      disabled={busy}
                      className="chip"
                      onClick={() => cancel(b)}
                    >
                      Cancelar
                    </button>
                  </>
                )}
                {(b.status !== "confirmed" || time < Date.now()) && (
                  <button
                    disabled={busy}
                    className="underline"
                    onClick={() => {
                      if (
                        window.confirm(
                          "¿Eliminar definitivamente esta reserva y los datos del cliente?",
                        )
                      )
                        void act({ action: "remove", booking: b.id });
                    }}
                  >
                    Eliminar
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
function Workshop({
  sku,
  account,
  desk,
  target,
  title,
  refresh,
  eligible,
}: {
  sku: Plan;
  account: Shop;
  desk: Desk;
  target: string;
  title: string;
  eligible: boolean;
  refresh: () => Promise<void>;
}) {
  const page = desk.pages.find((p) => p.product === sku && p.target === target);
  const [c, set] = useState<Config>(
    desk.drafts[sku + ":" + target] ?? page?.config ?? defaults[sku],
  );
  const [msg, say] = useState(""),
    [busy, wait] = useState(false);
  const expiry = page ? Date.parse(page.expires_at) : 0;
  const paid = expiry > Date.now();
  const body = {
    action: "service",
    product: sku,
    target,
    config: c.kind === "booking" ? c : { ...c, phone: cellphone(c.phone) },
  };
  const valid = serviceBuy.safeParse({ ...body, consent: true });
  const pending = account.orders.some(
    (o) => o.status === "pending" && o.target === sku + ":" + target,
  );
  async function act(action: object) {
    wait(true);
    say("");
    try {
      if ("action" in action) await service({ ...action, id: page?.id });
      await refresh();
      say("Datos actualizados.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const invalid =
    sku === "menu"
      ? "Indica tu WhatsApp y completa el nombre, la categoría y el precio de cada producto."
      : sku === "booking"
        ? "Elige al menos un día, un turno y un cupo."
        : "Completa tu nombre y presentación. Si agregas WhatsApp, usa un celular de Ecuador.";
  return (
    <>
      {page && (
        <div className="paper mb-5 grid min-w-0 gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <b>
              {!paid
                ? "Venció el "
                : !eligible
                  ? "Ficha fuera de la guía · Vigencia hasta el "
                  : page.active
                    ? "En línea hasta el "
                    : "En pausa · Vigencia hasta el "}
              {formatDate(page.expires_at)}
            </b>
            {paid && (
              <button
                className="chip"
                disabled={busy}
                onClick={() => act({ action: "pause", active: !page.active })}
              >
                {page.active ? "Pausar página" : "Reactivar página"}
              </button>
            )}
          </div>
          {paid && page.active && eligible && <PublicLink page={page} />}
          {sku === "profile" && (
            <div className="rounded-2xl bg-secondary p-4">
              <b>Últimos 30 días</b>
              <p>
                {page.stats.views} visitas · {page.stats.clicks} clics en
                eventos
              </p>
              <small>
                Una visita por pestaña de navegador. Los clics cuentan cada
                apertura desde tu perfil.
              </small>
            </div>
          )}
        </div>
      )}
      {page && sku === "booking" && (
        <Bookings page={page} act={act} busy={busy} />
      )}
      {msg && (
        <p role="status" className="mb-4 rounded-xl bg-secondary p-3">
          {msg}
        </p>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <form
          className="paper grid min-w-0 gap-4 p-5 sm:p-6"
          onSubmit={(e) => e.preventDefault()}
        >
          <h2 className="text-2xl">
            {sku === "profile" ? "Tu perfil" : title}
          </h2>
          {sku === "profile" && (
            <p>
              Tus eventos publicados y vigentes se actualizan automáticamente.
              Tienes {desk.events.length}.{" "}
              <Link className="link-more" href="/publicar">
                Registrar evento
              </Link>
            </p>
          )}
          <Editor
            published={!!page}
            c={c}
            set={(newC) => {
              set(newC);
              say("");
            }}
          />
          {!valid.success && <p className="text-sm">{invalid}</p>}
          {!eligible ? (
            <Link className="pill" href="/negocios#editor">
              Revisar mi ficha
            </Link>
          ) : pending ? (
            <Link className="pill" href="/espacios#pedidos">
              Revisar pago pendiente
            </Link>
          ) : (
            <>
              {paid && (
                <button
                  type="button"
                  className="pill disabled:opacity-50"
                  disabled={busy || !valid.success}
                  onClick={() =>
                    act({ ...body, action: "save", target: undefined })
                  }
                >
                  Guardar cambios
                </button>
              )}
              {expiry < Date.now() + 7 * 86400000 ? (
                <div className="border-t pt-4">
                  <h3 className="text-xl">
                    {page ? "Renovar por un mes" : "Publicar por un mes"}
                  </h3>
                  <p className="mt-2 text-sm">
                    {paid
                      ? "Se suma un mes a tu vigencia actual."
                      : "El mes empieza al confirmarse el pago."}{" "}
                    Se activará esta versión de la página.
                  </p>
                  <Pay
                    product={sku}
                    account={account}
                    order={body}
                    disabled={busy || !valid.success}
                  />
                </div>
              ) : (
                <p className="text-sm">
                  Puedes renovar en los últimos 7 días de vigencia. Tu QR y
                  enlace se conservan.
                </p>
              )}
            </>
          )}
          {msg && (
            <p className="text-sm" role="status">
              {msg}
            </p>
          )}
        </form>
        <div className="min-w-0 rounded-3xl bg-secondary p-3 sm:p-5 lg:sticky lg:top-4">
          <p className="eyebrow mb-3">Vista previa</p>
          <Showcase
            draft
            data={{
              id: "",
              product: sku,
              title,
              config: c,
              events: desk.events,
              expires_at: paid
                ? page!.expires_at
                : new Date(Date.now() + 30 * 86400000).toISOString(),
              used: {},
            }}
          />
        </div>
      </div>
    </>
  );
}
export function Manager({ sku }: { sku: Plan }) {
  const { account, error } = useShop();
  const [desk, load] = useState<Desk>(),
    [message, fail] = useState(""),
    [selected, select] = useState("");
  useEffect(() => {
    if (!account?.verified) return;
    select(new URLSearchParams(location.search).get("ficha") || "");
    let active = true;
    service<Desk>()
      .then((d) => {
        if (active) load(d);
      })
      .catch((e) => {
        if (active) fail(e.message);
      });
    return () => {
      active = false;
    };
  }, [account, sku]);
  if (error || message) return <p role="alert">{error || message}</p>;
  if (!account || (account.verified && !desk))
    return <p>Cargando servicios…</p>;
  const places = account.spaces.filter((s) => s.product === "business");
  const options = places.map(({ title, target }) => ({ title, target }));
  for (const p of desk?.pages ?? [])
    if (p.product === sku && !options.some((o) => o.target === p.target))
      options.push(p);
  const current =
    sku === "profile"
      ? { target: "organizador", title: "Perfil" }
      : options.find((p) => p.target === selected) || options[0];
  if (!account.verified || !desk || !current)
    return (
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="paper grid min-w-0 gap-5 p-6">
          <h2 className="text-2xl">
            {sku === "profile"
              ? "Tu agenda en un solo enlace"
              : "Conecta tu restaurante"}
          </h2>
          {sku === "profile" ? (
            <p>
              Entra con tu cuenta de organizador para personalizar tu página,
              reunir tus eventos publicados y ver sus estadísticas.
            </p>
          ) : (
            <p>
              Registra tu local gratis. Una vez aprobada la ficha, podrás
              configurar el servicio antes de pagar. Recibirás un QR descargable
              y un enlace para compartir. Puedes modificar los datos sin cambiar
              el código.
            </p>
          )}
          {!account.verified && <SignIn account={account} back={slugs[sku]} />}
          {sku !== "profile" && (
            <Link href="/negocios#editor" className="link-more">
              Registrar o revisar mi local →
            </Link>
          )}
        </div>
        <div className="min-w-0 rounded-3xl bg-secondary p-4">
          <p className="eyebrow mb-3">Ejemplo interactivo · Datos de muestra</p>
          <Showcase
            draft
            data={{
              id: "",
              title: "Cocina del Río",
              config: example[sku],
              product: sku,
              expires_at: new Date(Date.now() + 30 * 86400000).toISOString(),
              used: {},
              events:
                sku === "profile"
                  ? [
                      {
                        name: "Noche de jazz en el patio",
                        slug: "",
                        at: new Date(Date.now() + 604800000).toISOString(),
                        venue: "Las Peñas",
                      },
                    ]
                  : [],
            }}
          />
        </div>
      </div>
    );
  return (
    <>
      {sku !== "profile" && (
        <label className="mb-5 block max-w-lg">
          Local
          <select
            className="field-input"
            value={current.target}
            onChange={(e) => select(e.target.value)}
          >
            {options.map((p) => (
              <option key={p.target} value={p.target}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <Workshop
        key={current.target}
        sku={sku}
        title={current.title}
        target={current.target}
        account={account}
        desk={desk}
        eligible={
          sku === "profile" || places.some((p) => p.target === current.target)
        }
        refresh={async () => load(await service<Desk>())}
      />
    </>
  );
}
