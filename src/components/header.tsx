"use client";

import { useAgendaClock } from "@/app/events/components/useAgendaClock";
import { monigotesPath, showMonigotes } from "@/lib/city/monigotes";
import { ChevronDown, Menu, X, Route } from "lucide-react";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { useSaved } from "@/app/events/components/SavePlan";
import { useOrganizerHint } from "@/app/publicar/organizer-hint";
import { IntentLink as Link } from "./IntentLink";
import { Logo } from "./Logo";
import { ModeToggle } from "./mode-toggle";
import { navigation } from "./navigation";

export function Header() {
  const path = usePathname();
  const season = showMonigotes(useAgendaClock(""));
  const items = season
    ? navigation.flatMap((item) =>
        item.id === "cine"
          ? [
              item,
              {
                id: "monigotes",
                label: "Monigotes",
                icon: Route,
                href: monigotesPath,
              },
            ]
          : [item],
      )
    : navigation;
  const eventDetail = /^\/(events|eventos)\/[^/]+\/?$/.test(path);
  const saved = useSaved();
  const organizer = useOrganizerHint();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);

  function close() {
    setOpen(false);
    setExpanded(null);
  }

  useEffect(() => {
    if (open) nav.current?.querySelector("button")?.focus();
  }, [open]);

  useEffect(() => {
    if (!open && !expanded) return;
    const group = expanded
      ? document.getElementById("toggle-" + expanded)?.parentElement
      : null;
    if (open) group?.scrollIntoView({ block: "nearest" });
    const desktop = window.matchMedia("(min-width: 1024px)");
    function dismiss(e: Event) {
      // El selector de tema se abre en un portal fuera de la navegación.
      if (!(e.target instanceof Element) || e.target.closest('[role="menu"]'))
        return;
      if (
        !nav.current?.contains(e.target) &&
        !toggle.current?.contains(e.target)
      ) {
        close();
      } else if (
        desktop.matches &&
        e.type === "focusin" &&
        !group?.contains(e.target)
      ) {
        setExpanded(null);
      }
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (expanded) {
        document.getElementById("toggle-" + expanded)?.focus();
        setExpanded(null);
      } else {
        close();
        toggle.current?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("pointerdown", dismiss);
    desktop.addEventListener("change", close);
    window.addEventListener("popstate", close);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("pointerdown", dismiss);
      desktop.removeEventListener("change", close);
      window.removeEventListener("popstate", close);
    };
  }, [open, expanded]);

  return (
    <header className="masthead google-auto-adsense-exclude">
      <div className="wrap flex items-center justify-between gap-4">
        <Link
          href="/"
          className="min-w-0"
          aria-label="Guayaquil.app, inicio"
          onClick={close}
        >
          <Logo />
        </Link>
        <button
          type="button"
          className="grid size-11 shrink-0 place-items-center lg:hidden"
          ref={toggle}
          aria-expanded={open}
          aria-controls="navigation"
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          onClick={() => (open ? close() : setOpen(true))}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          ref={nav}
          id="navigation"
          className={open ? "primary-nav expanded" : "primary-nav"}
          aria-label="Principal"
        >
          {items.map(({ id, icon: Icon, label, href, links }) => {
            if (!links)
              return (
                <Link
                  key={id}
                  className="nav-item"
                  href={href}
                  aria-current={
                    path === href
                      ? "page"
                      : id === "monigotes" &&
                          path.startsWith(monigotesPath + "/")
                        ? "location"
                        : undefined
                  }
                  onClick={close}
                >
                  <Icon
                    size={18}
                    aria-hidden
                    className={
                      id === "cine" || id === "monigotes" ? "lg:hidden" : ""
                    }
                  />
                  {label}
                  {id === "planes" &&
                    saved.length > 0 &&
                    " (" + saved.length + ")"}
                </Link>
              );
            const account = id === "cuenta";
            const publish = id === "publicar";
            const shown = expanded === id;
            const current = account
              ? path === "/cuenta" ||
                path === "/login" ||
                (organizer && path === "/publicar")
              : (id === "eventos" &&
                  path.startsWith("/planes/") &&
                  !(
                    season &&
                    (path === monigotesPath ||
                      path.startsWith(monigotesPath + "/"))
                  )) ||
                links.some(
                  ({ href }) => path === href || path.startsWith(href + "/"),
                );
            return (
              <div className={"nav-group nav-" + id} key={id}>
                <button
                  type="button"
                  id={"toggle-" + id}
                  className={
                    publish && !eventDetail ? "pill nav-publish" : "nav-item"
                  }
                  aria-expanded={shown}
                  aria-controls={"menu-" + id}
                  data-current={current}
                  onClick={() => setExpanded(shown ? null : id)}
                >
                  <Icon
                    size={18}
                    aria-hidden
                    className={account || publish ? "" : "lg:hidden"}
                  />
                  <span className={account ? "lg:max-xl:sr-only" : ""}>
                    {label}
                  </span>
                  <ChevronDown className="nav-chevron" size={15} aria-hidden />
                </button>
                <div
                  role="group"
                  className="nav-panel"
                  hidden={!shown}
                  id={"menu-" + id}
                  aria-labelledby={"toggle-" + id}
                >
                  {links.map(
                    ({ href, label, icon: ItemIcon, heading, hint }) =>
                      organizer && href === "/login" ? null : (
                        <Fragment key={href}>
                          {heading && <p className="eyebrow">{heading}</p>}
                          <Link
                            href={href}
                            eager={href === "/eventos" && path === "/"}
                            onClick={close}
                            className="nav-option"
                          >
                            <ItemIcon
                              size={18}
                              className="sea shrink-0"
                              aria-hidden
                            />
                            <span>
                              {label}
                              {hint && (
                                <small className="mt-0.5 block text-xs font-medium text-muted-foreground">
                                  {hint}
                                </small>
                              )}
                            </span>
                          </Link>
                        </Fragment>
                      ),
                  )}
                  {account && (
                    <div className="mt-1 flex items-center justify-between border-t px-2 pt-2">
                      Tema <ModeToggle />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
