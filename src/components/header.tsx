"use client";

import { IntentLink as Link } from "./IntentLink";
import { Menu, Plus, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useRef, useEffect, useState } from "react";
import { useSaved } from "@/app/events/components/SavePlan";
import { Logo } from "./Logo";
import { ModeToggle } from "./mode-toggle";

const nav = [
  ["/", "Inicio"],
  ["/events", "Eventos"],
  ["/futbol", "Fútbol"],
  ["/mis-planes", "Mis planes"],
  ["/sobre-guayaquil", "Guía de la ciudad"],
];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const links = useRef<HTMLElement>(null);
  const saved = useSaved();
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
      <div className="wrap flex items-center justify-between gap-4">
        <Link
          href="/"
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
            href="/contacto#publicar"
            className="md:hidden"
            onClick={() => setOpen(false)}
          >
            Publica tu evento
          </Link>
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <ModeToggle />
          <Link
            href="/contacto#publicar"
            className="pill hidden md:inline-flex"
            onClick={() => setOpen(false)}
          >
            <Plus size={17} strokeWidth={2.5} /> Publica tu evento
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
