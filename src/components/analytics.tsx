"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { actions, sectionFor } from "@/lib/city/metrics";
import {
  campaignSession,
  readCampaign,
  type Campaign,
} from "@/lib/city/campaign";

import {
  metricsAllowed as allowsMetrics,
  rememberVisit,
} from "@/lib/city/acquisition";

let attribute: ReturnType<typeof campaignSession> | undefined;
function record(action: string, incoming?: Campaign, visit = false) {
  if (
    !["www.guayaquil.app", "guayaquil.app"].includes(location.hostname) ||
    !allowsMetrics()
  )
    return;
  const section = sectionFor(location.pathname);
  if (!section && !visit) return;
  attribute ??= campaignSession();
  const campaign = attribute(incoming);
  void fetch("/api/metricas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    referrerPolicy: "strict-origin",
    credentials: "omit",
    keepalive: true,
    body: JSON.stringify(
      section ? { section, action, campaign, visit } : { visit: true },
    ),
  }).catch(() => {});
}

export function track(
  event: string,
  props: Record<string, string | number> = {},
) {
  if (Object.hasOwn(actions, event)) record(event);
  const client = window as Window & {
    gtag?: (command: string, event: string, props: object) => void;
  };
  client.gtag?.("event", event, {
    ...props,
    page_location: location.origin + location.pathname,
  });
}

export function Analytics() {
  const pathname = usePathname();
  const query = useSearchParams();
  const last = useRef({ path: "", tags: "" });
  useEffect(() => {
    const incoming =
      allowsMetrics() && sectionFor(pathname) ? readCampaign(query) : undefined;
    function visible() {
      if (document.visibilityState !== "visible") return;
      const tags = JSON.stringify(incoming) ?? "";
      if (
        last.current.path === pathname &&
        (!tags || tags === last.current.tags)
      )
        return;
      last.current = { path: pathname, tags };
      record(
        "view",
        incoming,
        rememberVisit(pathname, query, document.referrer),
      );
    }
    visible();
    document.addEventListener("visibilitychange", visible);
    return () => document.removeEventListener("visibilitychange", visible);
  }, [pathname, query]);
  useEffect(() => {
    function click(e: MouseEvent) {
      const action = (e.target as Element)?.closest<HTMLElement>(
        "[data-action]",
      );
      if (action?.dataset.action)
        track(action.dataset.action, {
          film: action.dataset.title ?? "",
          cinema: action.dataset.cinema ?? "",
        });
      const anchor = (e.target as Element)?.closest<HTMLAnchorElement>(
        "a.event-tile,a[data-plan]",
      );
      if (anchor) {
        const slug =
          anchor.dataset.slug || new URL(anchor.href).pathname.split("/").pop();
        if (
          ["/eventos", "/events", "/mis-planes"].includes(location.pathname) ||
          location.pathname.startsWith("/futbol")
        ) {
          try {
            sessionStorage.setItem(
              "return:" + slug,
              location.pathname + location.search + location.hash,
            );
          } catch {}
          track(
            location.pathname === "/mis-planes" ? "saved_open" : "agenda_open",
          );
        }
      }
      const link = (e.target as Element)?.closest<HTMLAnchorElement>(
        "a[data-provider]",
      );
      if (link)
        track("ticket_click", {
          provider: link.dataset.provider!,
          event_slug: link.dataset.event ?? "",
        });
    }
    document.addEventListener("click", click);
    const seen = new WeakSet<Element>();
    const visibility = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (
            entry.isIntersecting &&
            entry.boundingClientRect.width > 0 &&
            entry.boundingClientRect.height > 0 &&
            entry.intersectionRatio >= 0.5 &&
            !seen.has(entry.target)
          ) {
            seen.add(entry.target);
            track("ad_slot_visible", {
              page_type: location.pathname.split("/")[1] || "home",
            });
            visibility.unobserve(entry.target);
          }
      },
      { threshold: 0.5 },
    );
    function findAds() {
      document
        .querySelectorAll('ins.adsbygoogle[data-ad-status="filled"]')
        .forEach((el) => {
          if (!seen.has(el)) visibility.observe(el);
        });
    }
    const observer = new MutationObserver(findAds);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-ad-status"],
    });
    findAds();
    return () => {
      document.removeEventListener("click", click);
      observer.disconnect();
      visibility.disconnect();
    };
  }, []);
  return null;
}
