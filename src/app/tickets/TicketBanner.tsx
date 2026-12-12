import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { TicketArt } from "./TicketArt";

export function TicketBanner({
  event,
}: {
  event?: { slug: string; time: string };
}) {
  const list = event
    ? { pathname: "/tickets", query: { evento: event.slug } }
    : "/tickets";
  const sell = event
    ? {
        pathname: "/tickets/vender",
        query: { evento: event.slug, funcion: event.time },
      }
    : "/tickets/vender";
  return (
    <section
      className={cn(
        "google-auto-adsense-exclude grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 self-start rounded-3xl bg-[#ffebc2] p-5 text-[#0b303c] sm:gap-x-5 sm:p-6",
        !event &&
          "mt-12 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-6 md:px-8 lg:px-10",
      )}
    >
      <TicketArt
        className={cn(
          "w-16 sm:w-24",
          event ? "xl:row-span-2 xl:w-28" : "lg:w-36",
        )}
      />
      <div className="contents sm:block">
        <h2
          className={cn(
            "text-balance text-2xl leading-tight sm:text-3xl",
            !event && "lg:text-4xl",
          )}
        >
          Tengo tickets y quiero venderlos
        </h2>
        <p className="col-span-2 text-pretty max-sm:text-sm sm:mt-2">
          Envía los datos al equipo. Revisamos el anuncio y coordinamos la
          venta.
        </p>
      </div>
      <div
        className={cn(
          "col-span-2 mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-3",
          event
            ? "xl:col-span-1 xl:justify-start"
            : "md:col-span-1 md:mt-0 md:flex-col",
        )}
      >
        <Link href={sell} prefetch={false} className="pill max-sm:w-full">
          Vender mis tickets <ArrowRight size={17} />
        </Link>
        <Link
          href={list}
          prefetch={false}
          className="link-more !text-[#075851]"
        >
          {event ? "Tickets de particulares" : "Ver tickets en venta"}
        </Link>
      </div>
    </section>
  );
}
