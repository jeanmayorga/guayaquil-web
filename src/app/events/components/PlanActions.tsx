"use client";
import Link from "next/link";
import {
  useSyncExternalStore,
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import {
  ArrowLeft,
  CalendarPlus,
  CalendarDays,
  ChevronDown,
  Share2,
  Copy,
  MessageCircle,
  Download,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
    <Link
      className="link-more mb-4 min-h-9 text-sm md:mb-5"
      href={path || "/eventos"}
    >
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
  date,
  locationRow,
  primary,
  children,
}: {
  date: ReactNode;
  locationRow: ReactNode;
  primary?: ReactNode;
  children?: ReactNode;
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
    history.replaceState(window.history.state, "", url);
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
  const actions = useRef<HTMLDivElement>(null);
  const [dock, setDock] = useState(false);
  useEffect(() => {
    if (ended || !actions.current || !("IntersectionObserver" in window))
      return;
    const observer = new IntersectionObserver(([entry]) =>
      setDock(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0),
    );
    observer.observe(actions.current);
    return () => observer.disconnect();
  }, [ended]);

  const mainAction =
    primary ||
    (!ended && (
      <SavePlan slug={event.slug} name={event.name} detail="primary" />
    ));
  const itemStyle = "min-h-11 cursor-pointer gap-3 rounded-lg px-3 font-medium";
  const menuStyle = "rounded-2xl p-1.5";
  return (
    <>
      <div className="flex items-center gap-2.5 py-3 sm:gap-3.5">
        <span className="sea grid size-10 shrink-0 place-items-center rounded-xl bg-secondary max-[360px]:hidden">
          <CalendarDays size={20} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          {future.length && !postponed ? (
            <label className="block text-sm font-semibold">
              Elige tu función
              <select
                className="field-input mt-1 min-h-10 w-full px-2 font-bold"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              >
                {future.map((s) => (
                  <option key={s} value={s}>
                    {sessionLabel(s)}
                  </option>
                ))}
              </select>
              <span role="status" className="sea mt-1 block">
                {price}
              </span>
            </label>
          ) : (
            date
          )}
        </div>
        {canAdd && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="link-more min-h-11 shrink-0 gap-1 text-[13px] sm:text-sm">
              Agendar <ChevronDown size={15} aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              collisionPadding={12}
              className={menuStyle}
            >
              <DropdownMenuItem className={itemStyle} asChild>
                <a
                  href={invitation(event, time).google}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track("calendar_google")}
                >
                  <CalendarPlus /> Google Calendar
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem className={itemStyle} onSelect={download}>
                <Download /> Apple / Outlook (.ics)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {locationRow}
      {children}
      <div
        ref={actions}
        className="mt-3 flex flex-wrap items-stretch gap-2.5 sm:mt-4"
      >
        {mainAction}
        {primary && !ended && (
          <SavePlan slug={event.slug} name={event.name} detail="secondary" />
        )}
        <DropdownMenu
          modal={false}
          onOpenChange={(open) => {
            if (open) setMessage("");
          }}
        >
          <DropdownMenuTrigger
            aria-label="Compartir"
            className={
              "chip min-h-12 justify-center " +
              (primary ? "size-12 p-0" : "sm:flex-[0.6]")
            }
          >
            <Share2 size={17} aria-hidden />
            <span className={primary ? "sr-only" : "max-[380px]:sr-only"}>
              Compartir
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className={menuStyle}
            collisionPadding={12}
          >
            <DropdownMenuItem className={itemStyle} asChild>
              <a
                href={"https://wa.me/?text=" + encodeURIComponent(text)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track("share_whatsapp")}
              >
                <MessageCircle /> WhatsApp
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem
              className={itemStyle}
              onSelect={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setMessage("Enlace copiado");
                  track("share_copy");
                } catch {
                  setMessage(url);
                }
              }}
            >
              <Copy /> Copiar enlace
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <p role="status" className="mt-2 break-all text-sm empty:hidden">
        {message}
      </p>
      {dock && mainAction && (
        <div className="event-dock fixed inset-x-0 bottom-0 z-20 flex flex-wrap gap-3 border-t bg-background px-[4.5%] pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] shadow-[0_-6px_20px_#062b3810] md:hidden">
          {mainAction}
        </div>
      )}
    </>
  );
}
