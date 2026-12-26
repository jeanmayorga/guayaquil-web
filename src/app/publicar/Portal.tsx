"use client";
import { eventPath } from "@/lib/urls";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  CalendarPlus,
  EyeOff,
  LogOut,
  Pencil,
  Plus,
} from "lucide-react";
import type { OwnedEvent } from "@/lib/organizer/event";
import { request, type Result } from "./client";
import { Access } from "./Access";
import { beforeLogout, signalAccountChange } from "../mis-planes/store";
import { setOrganizerHint } from "./organizer-hint";
import { sessionLabel } from "../events/sessions";

const Editor = dynamic(() => import("./Editor"), {
  loading: () => <p role="status">Abriendo editor…</p>,
});
type Account = { email: string; events: OwnedEvent[] };

export function Portal({ hasSession }: { hasSession: boolean }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(hasSession);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [withdraw, setWithdraw] = useState("");
  const [editing, setEditing] = useState<OwnedEvent | "new" | null>(null);

  useEffect(() => {
    if (!hasSession) {
      setOrganizerHint(false);
      return;
    }
    let active = true;
    request<Account>()
      .then((data) => {
        if (!active) return;
        setOrganizerHint(!!data.email);
        if (data.email) setAccount(data);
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
  }, [hasSession]);

  if (loading) return <p role="status">Cargando tus eventos…</p>;
  if (!account)
    return error ? (
      <div className="paper p-6">
        <p role="alert">{error}</p>
        <button className="pill mt-4" onClick={() => window.location.reload()}>
          Reintentar
        </button>
      </div>
    ) : (
      <Access />
    );

  function open(item: typeof editing) {
    setEditing(item);
    setWithdraw("");
    setError("");
    setNotice("");
    window.scrollTo(0, 0);
  }

  function saved({ event, cleanupPending }: Result, message: string) {
    setAccount(
      (previous) =>
        previous && {
          ...previous,
          events: [
            event,
            ...previous.events.filter((row) => row.id !== event.id),
          ],
        },
    );
    open(null);
    setNotice(
      message +
        (cleanupPending
          ? " Las fotos retiradas ya no se muestran. Reintentaremos borrarlas al volver al panel."
          : ""),
    );
  }

  async function leave(item?: OwnedEvent) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (item) {
        saved(
          await request<Result>("", {
            action: "unpublish",
            id: item.id,
            version: item.version,
          }),
          "Evento despublicado. Lo conservas como borrador.",
        );
      } else {
        await beforeLogout();
        await request("/acceso", undefined, "DELETE");
        signalAccountChange();
        setOrganizerHint(false);
        window.location.replace("/login");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (editing)
    return (
      <Editor
        item={editing === "new" ? undefined : editing}
        onCancel={() => open(null)}
        onSave={saved}
      />
    );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div className="min-w-0">
          <p className="eyebrow mb-3">Organizadores</p>
          <h1 className="page-title">Mis eventos</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="break-all text-muted-foreground">
              {account.email}
            </span>
            <Link href="/cuenta" className="link-more text-sm">
              Confirmar correo
            </Link>
            <Link href="/invitaciones" className="link-more text-sm">
              Crear invitación
            </Link>
            <Link href="/espacios" className="link-more text-sm">
              Mis espacios y compras
            </Link>
            <Link href="/servicios/organizadores" className="link-more text-sm">
              Mi página de organizador
            </Link>
            <Link href="/servicios/afiche" className="link-more text-sm">
              Diseñar afiche
            </Link>
            <Link href="/negocios/cartelera" className="link-more text-sm">
              Crear cartelera semanal
            </Link>
            <Link href="/negocios" className="link-more text-sm">
              Mis negocios y publicidad
            </Link>
            <Link href="/administracion" className="link-more text-sm">
              Administración
            </Link>
            <button
              className="link-more text-sm"
              onClick={() => leave()}
              disabled={busy}
            >
              <LogOut size={16} /> Cerrar sesión
            </button>
          </div>
        </div>
        {!!account.events.length && (
          <button className="pill" disabled={busy} onClick={() => open("new")}>
            <Plus size={18} /> Crear evento
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-5 font-bold text-destructive">
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="sea mt-5 rounded-xl bg-accent p-4 font-semibold"
        >
          {notice}
        </p>
      )}
      {!account.events.length && (
        <div className="paper mt-8 flex flex-col items-center p-8 text-center sm:p-16">
          <CalendarPlus size={40} className="sea mb-5" />
          <h2 className="section-title">Crea tu primer evento</h2>
          <p className="mb-6 mt-3 text-muted-foreground">
            Empieza con un nombre y guarda el borrador para completarlo después.
          </p>
          <button className="pill" onClick={() => open("new")}>
            <Plus size={18} /> Crear evento
          </button>
        </div>
      )}
      <ul className="mt-6 grid gap-4">
        {account.events.map((item, index) => (
          <li
            className="paper flex min-w-0 flex-wrap items-center gap-4 p-4 sm:p-5"
            key={item.id}
          >
            <div className="relative aspect-[1.25] w-20 overflow-hidden rounded-xl sm:w-36">
              <Image
                fill
                loading={index === 0 ? "eager" : "lazy"}
                unoptimized={!!item.images.length}
                className="object-cover"
                sizes="144px"
                src={
                  item.images.length
                    ? "/api/afiches/" + item.images[0]
                    : "/guayaquil-rio.png"
                }
                alt=""
              />
            </div>
            <div className="min-w-0 flex-1 basis-36">
              <p
                className={
                  item.published ? "eyebrow" : "eyebrow text-muted-foreground"
                }
              >
                {item.review === "pending"
                  ? "En revisión"
                  : item.review === "rejected"
                    ? "Devuelto · " + item.reason
                    : item.published
                      ? "Publicado"
                      : "Borrador"}
              </p>
              <h2 className="my-1 break-words text-2xl">{item.fields.name}</h2>
              <p className="text-sm text-muted-foreground">
                {item.fields.start
                  ? sessionLabel(item.fields.start + ":00")
                  : "Fecha pendiente"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
              {withdraw === item.id ? (
                <div>
                  <p className="mb-2 max-w-xs text-sm">
                    ¿Retirar de la agenda y conservar como borrador?
                  </p>
                  <button
                    className="pill mr-3"
                    disabled={busy}
                    onClick={() => leave(item)}
                  >
                    {busy ? "Retirando…" : "Sí, despublicar"}
                  </button>
                  <button
                    className="link-more"
                    disabled={busy}
                    onClick={() => setWithdraw("")}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <>
                  {item.published && (
                    <>
                      <a className="link-more mr-2" href={eventPath(item)}>
                        Ver ficha <ArrowUpRight size={16} />
                      </a>
                      <Link className="pill" href={"/espacios#" + item.slug}>
                        Destacar por $10
                      </Link>
                      <button
                        className="chip"
                        disabled={busy}
                        onClick={() => setWithdraw(item.id)}
                      >
                        <EyeOff size={16} /> Despublicar
                      </button>
                    </>
                  )}
                  <button
                    className="chip"
                    disabled={busy}
                    onClick={() => open(item)}
                  >
                    <Pencil size={16} />{" "}
                    {item.published ? "Editar" : "Editar y publicar"}
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
