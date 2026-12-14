"use client";

import { IntentLink as Link } from "./IntentLink";
import { Menu, Plus, UserRound, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useRef, useEffect, useState } from "react";
import { useSaved } from "@/app/events/components/SavePlan";
import { useOrganizerHint } from "@/app/publicar/organizer-hint";
import { Logo } from "./Logo";
import { ModeToggle } from "./mode-toggle";

const nav = [
  ["/descubrir", "Descubrir"],
  ["/events", "Eventos"],
  ["/futbol", "Fútbol"],
  ["/tickets", "Tickets"],
  ["/mis-planes", "Mis planes"],
  ["/sobre-guayaquil", "Guía"],
];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const links = useRef<HTMLElement>(null);
  const saved = useSaved();
  const organizer = useOrganizerHint();
  useEffect(() => {
    if (!open) return;
    links.current?.querySelector("a")?.focus();
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    function outside(e: Event) {
      // El selector de tema se abre en un portal fuera de la navegación.
      if (e.target instanceof Element && e.target.closest('[role="menu"]'))
        return;
      if (
        e.target instanceof Node &&
        !links.current?.contains(e.target) &&
        !toggle.current?.contains(e.target)
      )
        setOpen(false);
    }
    document.addEventListener("keydown", close);
    document.addEventListener("focusin", outside);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  return (
    <header className="masthead google-auto-adsense-exclude">
      <div className="wrap flex items-center justify-between gap-2 sm:gap-4">
        <Link
          href="/"
          className="min-w-0"
          aria-label="Guayaquil.app, inicio"
          onClick={() => setOpen(false)}
        >
          <Logo />
        </Link>
        <nav
          ref={links}
          id="navigation"
          className={open ? "primary-nav expanded" : "primary-nav"}
          aria-label="Principal"
        >
          {nav.map(([url, title]) => (
            <Link
              key={url}
              eager={url === "/events" && path === "/"}
              href={url}
              onClick={() => setOpen(false)}
              aria-current={
                path === url ||
                (url !== "/" && path.startsWith(url + "/")) ||
                (url === "/events" && path.startsWith("/planes/"))
                  ? "page"
                  : undefined
              }
            >
              {title}
              {url === "/mis-planes" && saved.length > 0
                ? " (" + saved.length + ")"
                : ""}
            </Link>
          ))}
          <Link
            href="/publicar"
            className="sm:hidden"
            onClick={() => setOpen(false)}
          >
            Publicar mi evento
          </Link>
          <Link
            href="/invitaciones"
            className="sm:hidden"
            onClick={() => setOpen(false)}
          >
            Crear invitación
          </Link>
          <Link
            href="/servicios"
            className="sm:hidden"
            onClick={() => setOpen(false)}
          >
            Servicios para negocios
          </Link>
          <Link
            href="/espacios"
            className="sm:hidden"
            onClick={() => setOpen(false)}
          >
            Espacios y compras
          </Link>
          <div className="flex items-center gap-3 sm:hidden">
            <ModeToggle /> Tema
          </div>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap sm:gap-3 xl:gap-4">
          <div className="hidden sm:flex">
            <ModeToggle />
          </div>
          <Link
            href={organizer ? "/publicar" : "/login"}
            className="sea inline-flex min-h-11 items-center gap-1.5 px-1 text-[13px] font-bold underline-offset-4 hover:underline sm:text-sm"
            onClick={() => setOpen(false)}
          >
            <UserRound size={17} aria-hidden className="hidden sm:block" />
            {organizer ? "Mis eventos" : "Iniciar sesión"}
          </Link>
          <Link
            href="/publicar"
            className="pill max-sm:size-10 max-sm:min-h-10 max-sm:p-0"
            title="Publicar mi evento"
            onClick={() => setOpen(false)}
          >
            <Plus size={17} strokeWidth={2.5} aria-hidden />
            <span className="max-sm:sr-only">
              Publicar
              <span className="lg:max-[1160px]:sr-only"> mi evento</span>
            </span>
          </Link>
          <button
            className="p-2 lg:hidden"
            ref={toggle}
            aria-expanded={open}
            aria-controls="navigation"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
