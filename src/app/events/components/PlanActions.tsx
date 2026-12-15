"use client";
import Link from "next/link";
import { useSyncExternalStore, useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import {
  ArrowLeft,
  CalendarPlus,
  Copy,
  MessageCircle,
  Download,
} from "lucide-react";
import { TicketBanner } from "@/app/tickets/TicketBanner";
import { useAgendaClock } from "./useAgendaClock";
import { track } from "@/components/analytics";
import { eventDate } from "../calendar";
import { isMatch } from "../../futbol/clubs";
import { priceLabel } from "../discover";
import { eventUrl, invitation } from "../invite";
import { sessionLabel, sessions } from "../sessions";
import type { EventCard } from "../types";
import { SavePlan } from "./SavePlan";

function listen(fn: () => void) {
  window.addEventListener("popstate", fn);
  window.addEventListener("function-change", fn);
  return () => {
    window.removeEventListener("popstate", fn);
    window.removeEventListener("function-change", fn);
  };
}
export function BackLink({ slug }: { slug: string }) {
  const path = useSyncExternalStore(
    listen,
    () => {
      try {
        const value = sessionStorage.getItem("return:" + slug);
        if (
          value &&
          /^\/(eventos|events|mis-planes|futbol(?:\/[a-z-]+)?)(?:[?#]|$)/.test(
            value,
          )
        )
          return value;
      } catch {}
      return "";
    },
    () => "",
  );
  return (
    <Link className="link-more mb-6" href={path || "/eventos"}>
      <ArrowLeft size={17} />
      {path === "/mis-planes"
        ? "Volver a Mis planes"
        : path.startsWith("/futbol")
          ? "Volver a fútbol"
          : path
            ? "Volver a resultados"
            : "Agenda de eventos"}
    </Link>
  );
}
function useSelectedSession(times: string[], initialNow: string) {
  const now = useAgendaClock(initialNow);
  const future = times.filter((t) => t > now);
  const parameter = useSyncExternalStore(
    listen,
    () => new URLSearchParams(location.search).get("funcion") || "",
    () => "",
  );
  return {
    future,
    selected: future.includes(parameter) ? parameter : future[0],
  };
}

export function RouteLink({ event, now }: { event: EventCard; now: string }) {
  const times = sessions(event);
  const { selected } = useSelectedSession(times, now);
  const time = selected || event.start_at;
  return time >= now &&
    !["sold_out", "inactive", "postponed"].includes(event.sale_status || "") ? (
    <Link
      className="pill"
      href={
        "/armar-plan?idea=evento-" +
        event.slug +
        (times.length ? "-" + time.replace(/\D/g, "") : "")
      }
    >
      Agregar a una ruta
    </Link>
  ) : null;
}
export function EventTicketBanner({
  slug,
  times,
  now,
}: {
  slug: string;
  times: string[];
  now: string;
}) {
  const { selected } = useSelectedSession(times, now);
  return selected ? <TicketBanner event={{ slug, time: selected }} /> : null;
}

export function PlanActions({
  event,
  now,
  ended,
}: {
  event: EventCard;
  now: string;
  ended: boolean;
}) {
  const options = sessions(event);
  const { future, selected } = useSelectedSession(options, now);
  const time = selected ?? event.start_at;
  const postponed = event.sale_status === "postponed";
  const canAdd =
    !ended && !postponed && (options.length ? future.length > 0 : true);
  const price = priceLabel(
    options.length
      ? {
          ...event,
          tickets: event.tickets?.filter((t) => t.session === time) ?? null,
        }
      : event,
  );
  const when = postponed
    ? "Fecha por confirmar"
    : format(eventDate(time), "EEEE d 'de' MMMM 'de' yyyy · HH:mm", {
        locale: es,
      });
  const url = eventUrl(event, time);
  const text = [
    event.name,
    when,
    event.location_name,
    ended
      ? isMatch(event.slug)
        ? "Ya pasó la hora de inicio"
        : "Evento finalizado"
      : price,
    url,
  ].join("\n");
  const [message, setMessage] = useState("");
  function setTime(next: string) {
    const url = new URL(location.href);
    url.searchParams.set("funcion", next);
    history.replaceState(null, "", url);
    setMessage("");
    window.dispatchEvent(new Event("function-change"));
  }
  function download() {
    const blob = new Blob([invitation(event, time).ics], {
      type: "text/calendar;charset=utf-8",
    });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = event.slug + ".ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 5000);
    track("calendar_ics");
  }
  return (
    <div className="mt-5 space-y-3">
      {!!future.length && (
        <div>
          <p className="mb-2 font-bold">Elige tu función</p>
          <div className="flex flex-wrap gap-2">
            {future.map((s) => (
              <button
                className="chip"
                aria-pressed={s === time}
                key={s}
                onClick={() => setTime(s)}
              >
                {sessionLabel(s)}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted-foreground" role="status">
            {price} · Usaremos esta función para compartir y añadir al
            calendario.
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {!ended && <SavePlan slug={event.slug} name={event.name} />}
        <a
          className="chip"
          href={"https://wa.me/?text=" + encodeURIComponent(text)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("share_whatsapp")}
        >
          <MessageCircle size={16} />
          WhatsApp
        </a>
        <button
          className="chip"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setMessage("Enlace copiado");
              track("share_copy");
            } catch {
              setMessage(url);
            }
          }}
        >
          <Copy size={16} />
          Copiar enlace
        </button>
      </div>
      {canAdd && (
        <div className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
          <a
            className="link-more"
            href={invitation(event, time).google}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("calendar_google")}
          >
            <CalendarPlus size={17} />
            Google Calendar
          </a>
          <button className="link-more" onClick={download}>
            <Download size={17} />
            Apple / Outlook (.ics)
          </button>
        </div>
      )}
      <p className="break-all text-sm" role="status">
        {message}
      </p>
    </div>
  );
}
