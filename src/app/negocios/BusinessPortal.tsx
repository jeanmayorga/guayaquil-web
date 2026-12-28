"use client";
import { routeSpace, routeUntil } from "@/lib/local/monigotes-ad";
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { adSpaces, adSpace } from "@/lib/local/advertising";
import { Pay } from "@/app/espacios/Pay";
import { useShop } from "@/lib/shop/client";
import { formatDate } from "@/lib/shop/model";
import { useEffect, useState, useSyncExternalStore } from "react";
import { community } from "@/lib/city/social";
import { type Business } from "@/lib/city/catalog";
import {
  kindList,
  products,
  hoursPattern,
  businessInput,
  type Product,
} from "@/lib/city/input";
type Entry = {
  publicPath?: string;
  handle?: string;
  id: string;
  target: string;
  kind: "business" | "campaign";
  status: string;
  details: Business & { title: string; product: Product; order?: string };
  reason: string;
  expires_at: string;
};
type Account = { verified: boolean; rows: Entry[] };
const status: Record<string, string> = {
  pending: "En revisión",
  approved: "Aprobado",
  rejected: "Devuelto",
  closed: "Retirado",
};
type PortalProps = { events: { id: string; name: string }[] };
export function BusinessPortal(props: PortalProps) {
  return (
    <Suspense fallback={<p>Cargando formulario…</p>}>
      <CampaignQuery {...props} />
    </Suspense>
  );
}
function CampaignQuery(props: PortalProps) {
  const selected = adSpace(useSearchParams().get("patrocinar"));
  return <Portal key={selected?.id || "negocios"} {...props} slot={selected} />;
}
function subscribePanel(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
function Portal({
  events,
  slot,
}: PortalProps & { slot?: (typeof adSpaces)[number] }) {
  const { account, error: shopError } = useShop();
  const panel = useSyncExternalStore(
    subscribePanel,
    () => (location.hash === "#solicitudes" ? "mis-anuncios" : "negocios"),
    () => "negocios",
  );
  const back = slot?.id.startsWith("gye-") ? slot.id : panel;
  const [mine, setMine] = useState<Account>(),
    [editing, setEditing] = useState<Entry>(),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [product, setProduct] = useState<Product>(slot ? "sponsor" : "home"),
    [mode, setMode] = useState<"business" | "campaign">(
      slot ? "campaign" : "business",
    );
  useEffect(() => {
    community<Account>({ action: "mine" })
      .then(setMine)
      .catch((e) => setMessage(e.message));
  }, []);
  useEffect(() => {
    if (
      (mine || message) &&
      ["#editor", "#solicitudes"].includes(location.hash)
    ) {
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ block: "start" });
    }
  }, [mine, message]);
  const b = editing?.details;
  async function send(input: object) {
    setBusy(true);
    setMessage("");
    try {
      await community(input);
      setMine(await community<Account>({ action: "mine" }));
      setEditing(undefined);
      setMessage(
        "action" in input && input.action === "withdraw"
          ? "Solicitud retirada."
          : product === "sponsor" && mode === "campaign"
            ? "Anuncio recibido. Te enviaremos el enlace de pago por correo cuando lo aprobemos."
            : mode === "business"
              ? "Ficha recibida. Revisa el estado en Mis locales."
              : "Solicitud recibida. Revisa el estado en Mis anuncios.",
      );
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!mine?.verified)
    return (
      <div id="editor" className="paper mt-6 p-6">
        <h2 className="text-2xl" id="solicitudes">
          {slot ? "Crea tu anuncio · " + slot.name : "Mis anuncios y locales"}
        </h2>
        {slot && (
          <p className="my-3">
            {products.sponsor[1]} con IVA incluido. Envía tu anuncio a revisión.
            Una vez aprobado, paga con PayPhone en Mis anuncios. Tu anuncio se
            publicará al confirmarse el pago.
          </p>
        )}
        <p className="my-3">
          {message ||
            "Usa tu cuenta de organizador y confirma tu correo para continuar."}
        </p>
        <div className="flex flex-wrap gap-4">
          <Link className="pill" href={"/login?volver=" + back}>
            Iniciar sesión
          </Link>
          <Link className="link-more" href={"/login?registro=1&volver=" + back}>
            Crear cuenta
          </Link>
          <Link className="link-more" href={"/cuenta?volver=" + back}>
            Confirmar correo
          </Link>
        </div>
      </div>
    );
  const targets =
    product === "sponsor"
      ? adSpaces
      : ["premium", "promo"].includes(product)
        ? mine.rows
            .filter((i) => i.kind === "business" && i.status === "approved")
            .map((i) => ({ id: i.target, name: i.details.name }))
        : events;
  const ads = mine.rows.filter((row) => row.kind === "campaign");
  const businesses = mine.rows.filter((row) => row.kind === "business");
  return (
    <div className="mt-7 grid items-start gap-5 lg:grid-cols-[1.3fr_1fr]">
      <section className="paper min-w-0 p-5 sm:p-7" id="editor">
        <div className="mb-5 flex flex-wrap gap-2">
          <button
            className="chip"
            aria-pressed={mode === "business"}
            onClick={() => {
              setMode("business");
              setEditing(undefined);
            }}
          >
            Nuevo local
          </button>
          <button
            className="chip"
            aria-pressed={mode === "campaign"}
            onClick={() => setMode("campaign")}
          >
            Crear anuncio
          </button>
        </div>
        {mode === "business" ? (
          <form
            className="grid gap-4"
            key={editing?.id || "new"}
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const hours = fd.getAll("day");
              fd.delete("day");
              const parsed = businessInput.safeParse({
                ...Object.fromEntries(fd),
                linkProfiles: fd.has("linkProfiles"),
                price: Number(fd.get("price")),
                hours,
              });
              if (!parsed.success) {
                setMessage(
                  "Revisa la ficha. Las promociones necesitan fecha de cierre y los enlaces deben usar HTTPS.",
                );
                return;
              }
              void send({
                action: "business",
                target: editing?.target || "",
                details: parsed.data,
              });
            }}
          >
            <h2 className="text-2xl">
              {b ? "Editar ficha" : "Datos del local"}
            </h2>
            {!editing && (
              <label>
                Enlace personalizado (opcional)
                <input
                  name="handle"
                  className="field-input"
                  maxLength={40}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  placeholder="cafe-de-tere"
                />
                <span className="mt-1 block text-xs font-normal">
                  Usa minúsculas, números y guiones. Al aprobar tu ficha se
                  reservarán el enlace y tu perfil @. Si ya existen, agregaremos
                  un sufijo.
                </span>
              </label>
            )}
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                name="linkProfiles"
                defaultChecked={b?.linkProfiles}
              />
              Enlazar este local con mis otras sucursales y mi agenda de
              organizador que también tengan esta opción activa.
            </label>
            <label>
              Tipo
              <select
                className="field-input"
                name="kind"
                defaultValue={b?.kind}
              >
                {kindList.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            {(
              [
                ["name", "Nombre", 80],
                ["zone", "Sector", 60],
                ["address", "Dirección", 150],
                ["info", "Especialidades y ambiente", 300],
                ["price", "Consumo promedio en USD por persona", 6],
                ["menu", "Enlace al menú", 550],
                ["cuisine", "Tipo de cocina", 40],
                ["photo", "Enlace a foto autorizada", 550],
                ["phone", "WhatsApp de reservas · 5939XXXXXXXX", 12],
                ["promo", "Promoción o happy hour", 120],
                ["until", "Fin de la promoción", 10],
              ] as const
            ).map(([field, name, size], n) => (
              <label key={field}>
                {name}
                {n > 5 ? " (opcional)" : ""}
                <input
                  name={field}
                  defaultValue={b?.[field]}
                  className="field-input"
                  maxLength={size}
                  required={n <= 5}
                  type={
                    field === "until"
                      ? "date"
                      : field === "menu" || field === "photo"
                        ? "url"
                        : field === "price"
                          ? "number"
                          : "text"
                  }
                  step={field === "price" ? "0.01" : undefined}
                  min={field === "price" ? 0.01 : undefined}
                  pattern={field === "phone" ? "5939[0-9]{8}" : undefined}
                />
              </label>
            ))}
            <fieldset>
              <legend className="font-bold">Horarios de atención</legend>
              <p className="mb-2 text-sm">
                Ejemplo 09:00-13:00,15:00-22:00. Deja vacío si cierras ese día.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  "Domingo",
                  "Lunes",
                  "Martes",
                  "Miércoles",
                  "Jueves",
                  "Viernes",
                  "Sábado",
                ].map((day, n) => (
                  <label key={day}>
                    {day}
                    <input
                      name="day"
                      defaultValue={b?.hours[n]}
                      className="field-input"
                      placeholder="09:00-18:00"
                      pattern={hoursPattern}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              <input type="checkbox" required /> Represento al establecimiento y
              autorizo publicar estos datos y la foto.
            </label>
            <button disabled={busy} className="pill">
              Enviar ficha a revisión
            </button>
          </form>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              void send({
                action: "campaign",
                target: fd.get("target"),
                details: {
                  product,
                  title: fd.get("title"),
                  rate: Number(fd.get("rate") || 5),
                },
              });
            }}
          >
            <p>
              Para destacar una ficha propia aprobada, visita{" "}
              <Link className="link-more" href="/espacios">
                Comprar un espacio
              </Link>
              . Aquí puedes solicitar otros espacios publicitarios.
            </p>
            <label>
              Producto
              <select
                className="field-input"
                value={product}
                onChange={(e) => setProduct(e.target.value as Product)}
              >
                {Object.entries(products)
                  .filter(([key]) => !["featured", "premium"].includes(key))
                  .map(([k, [name]]) => (
                    <option value={k} key={k}>
                      {name}
                    </option>
                  ))}
              </select>
            </label>
            <p className="sea font-bold">{products[product][1]}</p>
            <label>
              Destino
              <select
                defaultValue={product === "sponsor" ? slot?.id : undefined}
                key={product}
                name="target"
                className="field-input"
                required
              >
                {!targets.length && (
                  <option value="">Necesitas una ficha aprobada</option>
                )}
                {targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            {product === "sponsor" && (
              <p className="text-sm">
                Elige el destino y escribe el mensaje que quieres publicar. La
                revisión es gratuita. Tras la aprobación, te enviaremos un
                correo para pagar con PayPhone. El anuncio aparecerá como
                publicidad durante 30 días desde la confirmación, sin renovación
                automática.
              </p>
            )}
            <label>
              Nombre del anunciante y mensaje
              <input
                className="field-input"
                name="title"
                required
                maxLength={120}
                minLength={3}
              />
            </label>
            {product === "commission" && (
              <label>
                Comisión propuesta (%)
                <input
                  type="number"
                  className="field-input"
                  name="rate"
                  required
                  min={5}
                  max={10}
                  defaultValue={5}
                />
              </label>
            )}
            <button className="pill" disabled={busy || !targets.length}>
              {product === "sponsor"
                ? "Enviar anuncio a revisión"
                : "Solicitar revisión"}
            </button>
          </form>
        )}
        <p className="mt-4" role="status">
          {message}
        </p>
      </section>
      <section id="solicitudes" className="min-w-0 scroll-mt-5">
        <h2 className="mb-4 text-2xl">Mis anuncios</h2>
        {ads.length ? (
          ads.map(renderEntry)
        ) : (
          <p>
            Aún no tienes anuncios.{" "}
            <Link className="link-more" href="/publicidad">
              Crea tu anuncio
            </Link>
          </p>
        )}
        {businesses.length > 0 && (
          <>
            <h2 className="mb-4 mt-6 text-2xl">Mis locales</h2>
            {businesses.map(renderEntry)}
          </>
        )}
      </section>
    </div>
  );

  function renderEntry(i: Entry) {
    const sponsor = i.details.product === "sponsor";
    const pending =
      sponsor &&
      account?.orders.some(
        (o) =>
          o.product === "sponsor" &&
          o.campaign === i.id &&
          o.status === "pending",
      );
    const payable =
      sponsor && i.status === "approved" && !i.expires_at && !i.details.order;
    const space = sponsor ? adSpace(i.target) : undefined;
    return (
      <article key={i.id} className="paper mb-3 break-words p-5">
        <p className="eyebrow">
          {i.expires_at && Date.parse(i.expires_at) < Date.now()
            ? "Vencido"
            : payable
              ? pending
                ? "Verifica tu pago"
                : "Aprobado · Falta el pago"
              : status[i.status]}
        </p>
        <h3 className="my-2 text-xl">{i.details.name || i.details.title}</h3>
        {sponsor && (
          <p className="mb-2 text-sm font-semibold">
            {space?.name || i.target} · $100{" "}
            {i.target === routeSpace.id ? routeUntil : "por 30 días"}
          </p>
        )}
        {i.publicPath && (
          <Link className="link-more my-2" href={i.publicPath}>
            guayaquil.app{i.handle ?? i.publicPath}
          </Link>
        )}
        <p>{i.reason}</p>
        {sponsor && i.status === "pending" && (
          <p className="text-sm">
            Cuando aprobemos el anuncio, recibirás el enlace de pago en el
            correo de tu cuenta. También podrás pagarlo aquí.
          </p>
        )}
        {payable &&
          (pending ? (
            <Link href="/espacios#pedidos" className="pill mt-3">
              Continuar o verificar en Mis compras
            </Link>
          ) : !space ? (
            <p>Este destino ya no está disponible.</p>
          ) : shopError ? (
            <p role="alert">{shopError}</p>
          ) : !account ? (
            <p>Cargando opciones de pago…</p>
          ) : (
            <form onSubmit={(e) => e.preventDefault()}>
              <Pay
                product="sponsor"
                order={{
                  action: "sponsor",
                  campaign: i.id,
                  target: i.target,
                }}
                account={account}
              />
            </form>
          ))}
        {sponsor &&
          i.status === "approved" &&
          i.expires_at &&
          Date.parse(i.expires_at) > Date.now() && (
            <p>
              Activo{" "}
              {i.target === routeSpace.id
                ? routeUntil
                : "hasta el " + formatDate(i.expires_at)}
              .{" "}
              {space && (
                <Link className="link-more" href={space.path}>
                  Ver anuncio
                </Link>
              )}
            </p>
          )}
        <div className="mt-3 flex flex-wrap gap-3">
          {i.kind === "business" && (
            <a
              href="#editor"
              className="chip"
              onClick={() => {
                setMode("business");
                setEditing(i);
              }}
            >
              Editar ficha
            </a>
          )}
          {i.kind === "business" && i.status === "approved" && (
            <Link className="pill" href={"/espacios#" + i.target}>
              Destacar por $15 · 30 días
            </Link>
          )}
          {i.details.order && (
            <Link className="chip" href="/espacios#pedidos">
              Ver compra
            </Link>
          )}
          {!pending &&
            !i.details.order &&
            ["pending", "approved"].includes(i.status) && (
              <button
                className="chip"
                disabled={busy}
                onClick={() => send({ action: "withdraw", id: i.id })}
              >
                Retirar
              </button>
            )}
        </div>
      </article>
    );
  }
}
