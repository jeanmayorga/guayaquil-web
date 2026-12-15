"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Ticket,
  ShieldCheck,
} from "lucide-react";
import { Poster } from "@/app/events/components/Poster";
import { sessionLabel } from "@/app/events/sessions";
import { type TicketEvent, usd, countLabel } from "@/lib/tickets/catalog";
import { Contact, PrivacyNote, Receipt, useSubmission } from "../Contact";
import { TicketArt } from "../TicketArt";

export function Seller({
  events,
  initialSlug,
  initialTime,
}: {
  events: TicketEvent[];
  initialSlug?: string;
  initialTime?: string;
}) {
  const [slug, setSlug] = useState(initialSlug || "");
  const event = events.find((e) => e.slug === slug);
  const [time, setTime] = useState(initialTime || "");
  const starts = event?.times.includes(time) ? time : event?.times[0];
  const [sector, setSector] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState(1);
  const cents = Math.round(Number(price.replace(",", ".")) * 100);
  const { submit, error, reference, pending } = useSubmission();

  if (reference)
    return (
      <section className="paper max-w-2xl p-6 sm:p-9">
        <Receipt reference={reference} selling />
        <Link className="pill mt-6" href="/tickets">
          Ver tickets en venta <ArrowRight size={17} />
        </Link>
      </section>
    );
  if (!events.length)
    return (
      <p>
        Por ahora no hay funciones disponibles.{" "}
        <Link className="link-more" href="/eventos">
          Ver agenda
        </Link>
      </p>
    );
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.45fr_1fr] lg:gap-10">
      <form
        method="post"
        className="paper min-w-0 p-5 text-sm font-bold sm:p-8"
        onSubmit={(e) =>
          submit(e, { action: "offer", slug, starts_at: starts, sector, price })
        }
      >
        <fieldset disabled={pending} className="grid min-w-0 gap-5">
          <h2 className="flex items-center gap-2 text-2xl">
            <Ticket size={23} className="sea" /> Datos de tus tickets
          </h2>
          <label className="min-w-0">
            Evento
            <select
              required
              className="field-input mt-2 truncate pr-6 text-base font-normal"
              value={event?.slug ?? ""}
              onChange={(e) => {
                setSlug(e.target.value);
                setTime("");
              }}
            >
              <option value="">Elige un evento</option>
              {events.map((e) => (
                <option value={e.slug} key={e.slug}>
                  {e.name} ·{" "}
                  {e.times.length > 1
                    ? e.times.length + " funciones"
                    : sessionLabel(e.times[0])}
                </option>
              ))}
            </select>
            {initialSlug && !event && (
              <span className="mt-1 block font-normal text-muted-foreground">
                Elige una función vigente.
              </span>
            )}
          </label>
          {event && starts && (
            <p className="-mt-3 break-words font-normal text-muted-foreground lg:hidden">
              {event.name} · {sessionLabel(starts)} · {event.venue}
            </p>
          )}
          {event && event.times.length > 1 && (
            <label>
              Función
              <select
                className="field-input mt-2 text-base font-normal"
                value={starts}
                onChange={(e) => setTime(e.target.value)}
              >
                {event.times.map((t) => (
                  <option key={t} value={t}>
                    {sessionLabel(t)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Localidad
            <input
              className="field-input mt-2 text-base font-normal"
              required
              minLength={2}
              maxLength={60}
              placeholder="Ej. General, tribuna o VIP"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
            />
          </label>
          <div className="grid grid-cols-[1fr_1.55fr] items-end gap-4">
            <label>
              Cantidad
              <select
                className="field-input mt-2 text-base font-normal"
                name="quantity"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              >
                {Array.from({ length: 20 }, (_, i) => (
                  <option key={i + 1}>{i + 1}</option>
                ))}
              </select>
            </label>
            <label>
              Precio por ticket{" "}
              <span className="max-[365px]:sr-only">(USD)</span>
              <span className="relative mt-2 block">
                <span className="absolute left-4 top-3.5 text-muted-foreground">
                  $
                </span>
                <input
                  className="field-input pl-9 text-base font-normal"
                  required
                  type="text"
                  inputMode="decimal"
                  maxLength={8}
                  placeholder="0.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </span>
            </label>
          </div>
          <div
            className="flex flex-wrap items-center justify-between gap-x-2 rounded-xl bg-secondary px-4 py-3"
            aria-live="polite"
          >
            <span>Total por {countLabel(quantity)}</span>
            <strong className="text-lg">
              {cents > 0 && cents < 10000000 ? usd(cents * quantity) : "—"}
            </strong>
          </div>
          <div className="border-t pt-5">
            <h2 className="mb-2 text-2xl">Tu contacto</h2>
            <PrivacyNote />
          </div>
          <Contact selling />
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <button className="pill min-h-12 text-base disabled:opacity-60">
            {pending ? "Enviando…" : "Enviar a revisión"}{" "}
            <ArrowRight size={18} />
          </button>
        </fieldset>
      </form>
      <aside className="grid min-w-0 gap-6 lg:sticky lg:top-6">
        <div className="overflow-hidden rounded-3xl bg-[#ffebc2] text-[#0b303c]">
          {event ? (
            <div className="relative aspect-[2.18] bg-[#0b303c]">
              <Poster key={event.slug} src={event.cover} />
            </div>
          ) : (
            <TicketArt className="mx-auto w-3/5 max-w-64 py-4" />
          )}
          <div className="relative border-t-2 border-dashed border-[#0b303c]/25 p-6 before:absolute before:-left-3 before:-top-3 before:size-6 before:rounded-full before:bg-background after:absolute after:-right-3 after:-top-3 after:size-6 after:rounded-full after:bg-background sm:p-7">
            <p className="eyebrow !text-[#075851]">Vista previa</p>
            <h2 className="mt-2 break-words text-2xl sm:text-3xl">
              {event?.name || "Tu evento"}
            </h2>
            {event && starts && (
              <div className="mt-3 grid gap-2 text-sm font-medium">
                <p className="flex items-center gap-2">
                  <CalendarDays size={17} />
                  {sessionLabel(starts)}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="shrink-0" size={17} />
                  {event.venue}
                </p>
              </div>
            )}
            <p className="mt-4 break-words font-bold">
              {countLabel(quantity)} · {sector.trim() || "Localidad"}
              {cents > 0 && cents < 10000000 && " · " + usd(cents) + " c/u"}
            </p>
          </div>
        </div>
        <div className="px-1 text-sm leading-relaxed text-muted-foreground sm:px-3">
          <h2 className="mb-2 flex items-center gap-2 text-xl text-foreground">
            <ShieldCheck className="sea" size={21} /> Protege tus entradas
          </h2>
          <p>
            No compartas códigos QR, fotos de tus tickets ni datos bancarios.
            Confirma con la boletería que puedes transferir las entradas.
          </p>
          <p className="mt-3">
            Si el equipo aprueba tu anuncio, recibirá las consultas y te
            escribirá por WhatsApp. Guayaquil.app no procesa pagos.
          </p>
          <p className="mt-3">
            ¿No encuentras tu evento?{" "}
            <Link className="sea font-bold underline" href="/contacto">
              Escríbenos
            </Link>
          </p>
        </div>
      </aside>
    </div>
  );
}
