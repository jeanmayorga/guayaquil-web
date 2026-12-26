"use client";
import { eventPath } from "@/lib/urls";

import { useEffect, useState } from "react";
import { LogOut, MessageCircle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Access } from "../../publicar/Access";
import { beforeLogout, signalAccountChange } from "../../mis-planes/store";
import { setOrganizerHint } from "../../publicar/organizer-hint";
import { request } from "../../publicar/client";
import { sessionLabel } from "../../events/sessions";
import {
  type Contact,
  type Submission,
  countLabel,
  usd,
} from "@/lib/tickets/catalog";

type Account = { email: string; items: Submission[] };
const labels = {
  pending: "Por revisar",
  approved: "Publicado",
  closed: "Retirado",
  sold: "Vendido",
  rejected: "Rechazado",
};
const ref = (id: string) => id.slice(0, 8).toUpperCase();

function Phone({ person }: { person: Contact }) {
  return (
    <button
      type="button"
      onClick={() =>
        window.open(
          "https://wa.me/" + person.phone,
          "_blank",
          "noopener,noreferrer",
        )
      }
      className="link-more text-left"
    >
      <MessageCircle size={17} className="shrink-0" />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {person.name} ·{" "}
        <span className="whitespace-nowrap">+{person.phone}</span>
      </span>
    </button>
  );
}

export function Inbox() {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState("Por revisar");

  useEffect(() => {
    let active = true;
    request<Account>("/tickets")
      .then((result) => {
        if (active) {
          setOrganizerHint(!!result.email);
          setAccount(result);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function change(data?: object) {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      if (data) await request("/tickets", data);
      setAccount(await request<Account>("/tickets"));
      if (data) setNotice("Cambio guardado.");
    } catch (err) {
      setAccount(null);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }
  async function signOut() {
    setLoading(true);
    try {
      await beforeLogout();
      await request("/acceso", undefined, "DELETE");
      signalAccountChange();
      setOrganizerHint(false);
      window.location.replace("/tickets/revision");
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  if (!account && loading) return <p role="status">Abriendo la bandeja…</p>;
  if (!account)
    return (
      <div className="paper p-6">
        <p role="alert">{error}</p>
        <button className="pill mr-5 mt-4" onClick={() => change()}>
          Actualizar
        </button>
        <button className="link-more" onClick={signOut}>
          Cerrar sesión
        </button>
      </div>
    );
  if (!account.email) return <Access team />;
  const items = account.items;
  const groups: Record<string, Submission[]> = {
    "Por revisar": items.filter((i) => i.status === "pending" && i.current),
    Consultas: items.filter((i) => i.inquiries.some((q) => !q.handled)),
    Publicados: items.filter((i) => i.status === "approved" && i.current),
    Archivo: items.filter(
      (i) => !i.current || !["pending", "approved"].includes(i.status),
    ),
  };
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Equipo de Guayaquil.app</p>
          <h1 className="page-title my-3">Revisión de tickets</h1>
          <p className="break-all text-sm text-muted-foreground">
            {account.email}
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <button className="chip" disabled={loading} onClick={() => change()}>
            <RefreshCw size={16} /> Actualizar
          </button>
          <button className="link-more" disabled={loading} onClick={signOut}>
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </div>
      <div className="my-6 flex flex-wrap gap-2">
        {Object.entries(groups).map(([key, rows]) => (
          <button
            key={key}
            className="chip"
            aria-pressed={key === tab}
            onClick={() => {
              setTab(key);
              setNotice("");
            }}
          >
            {key} ({rows.length})
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <p className="sea mb-4 font-bold" role="status">
        {loading ? "Actualizando…" : notice}
      </p>
      {!groups[tab].length && (
        <p className="paper p-8 text-center">
          No hay solicitudes en esta sección.
        </p>
      )}
      <div className="grid gap-5">
        {groups[tab].map((item) => (
          <Listing
            key={item.id + "-" + item.quantity}
            item={item}
            disabled={loading}
            change={change}
          />
        ))}
      </div>
    </>
  );
}

function Listing({
  item,
  disabled,
  change,
}: {
  item: Submission;
  disabled: boolean;
  change: (input: object) => void;
}) {
  const { id, status, quantity, current } = item;
  const [sold, setSold] = useState(1);
  return (
    <article className="paper min-w-0 break-words p-5 sm:p-7">
      <p className="eyebrow">
        {!current && ["approved", "pending"].includes(status)
          ? "Fuera de agenda"
          : labels[status]}{" "}
        · {ref(id)}
      </p>
      <h2 className="my-2 text-2xl">
        <Link
          href={eventPath(item, item.starts_at)}
          className="hover:underline"
          target="_blank"
        >
          {item.event_name}
        </Link>
      </h2>
      <p className="text-sm">
        {sessionLabel(item.starts_at)} · {countLabel(quantity)} · {item.sector}{" "}
        · {usd(item.cents)} c/u
      </p>
      <div className="my-4 flex flex-wrap items-center gap-2">
        <b>Vende</b>
        <Phone person={item} />
      </div>
      {status === "pending" && (
        <p className="mb-3 text-sm text-muted-foreground">
          Contacta al vendedor y confirma que la entrada se puede transferir.
          Revisa que la localidad no incluya datos privados.
        </p>
      )}
      <fieldset
        className="flex min-w-0 flex-wrap items-center gap-3"
        disabled={disabled}
      >
        {status === "pending" && (
          <>
            {current && (
              <button
                className="pill"
                onClick={() => {
                  if (
                    confirm(
                      "¿Confirmaste los datos con el vendedor y quieres publicar el anuncio?",
                    )
                  )
                    change({ action: "approve", id });
                }}
              >
                Aprobar y publicar
              </button>
            )}
            <button
              className="chip"
              onClick={() => {
                if (confirm("¿Rechazar esta solicitud?"))
                  change({ action: "reject", id });
              }}
            >
              Rechazar
            </button>
          </>
        )}
        {status === "approved" && (
          <>
            <select
              aria-label="Cantidad vendida"
              className="field-input w-auto"
              value={sold}
              onChange={(e) => setSold(Number(e.target.value))}
            >
              {Array.from({ length: quantity }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {countLabel(i + 1)}
                </option>
              ))}
            </select>
            <button
              className="pill"
              onClick={() => {
                if (
                  confirm("¿Registrar la venta de " + countLabel(sold) + "?")
                ) {
                  change({
                    action: "sell",
                    id,
                    remaining: quantity - sold,
                    expected: quantity,
                  });
                  setSold(1);
                }
              }}
            >
              Registrar venta
            </button>
            <button
              className="chip"
              onClick={() => {
                if (confirm("¿Retirar este anuncio?"))
                  change({ action: "close", id });
              }}
            >
              Retirar anuncio
            </button>
          </>
        )}
      </fieldset>
      {item.inquiries.length > 0 && (
        <section className="mt-6 border-t pt-4">
          <h3 className="text-lg">Consultas de compra</h3>
          {item.inquiries.map((q) => (
            <div className="mt-3 flex flex-wrap items-center gap-3" key={q.id}>
              <span className="text-sm">
                {ref(q.id)} · {countLabel(q.quantity)}
              </span>
              <Phone person={q} />
              {q.handled ? (
                <span className="text-sm">Atendida</span>
              ) : (
                <button
                  className="chip"
                  disabled={disabled}
                  onClick={() => change({ action: "handled", id: q.id })}
                >
                  Marcar atendida
                </button>
              )}
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
