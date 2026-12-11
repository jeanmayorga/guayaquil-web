"use client";

import Link from "next/link";
import { Menu, Plus, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";
import { ModeToggle } from "./mode-toggle";

const nav = [
  ["/", "Inicio"],
  ["/events", "Eventos"],
  ["/sobre-guayaquil", "Guía de la ciudad"],
  ["/consulta-titulos", "Consultar títulos"],
];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header
      className="masthead google-auto-adsense-exclude"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <div className="wrap flex items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="Guayaquil.app, inicio"
          onClick={() => setOpen(false)}
        >
          <Logo />
        </Link>
        <nav
          id="navigation"
          className={open ? "primary-nav expanded" : "primary-nav"}
          aria-label="Principal"
        >
          {nav.map(([url, title]) => (
            <Link
              key={url}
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
