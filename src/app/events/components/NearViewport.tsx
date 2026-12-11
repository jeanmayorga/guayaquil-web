"use client";

import { useCallback, useState, type ReactNode } from "react";

// Una sola observación para los afiches y mapas que quedan fuera de pantalla.
const onApproach = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | undefined;

function observe(element: Element, reveal: () => void) {
  if (!("IntersectionObserver" in window)) {
    reveal();
    return;
  }
  observer ??= new IntersectionObserver(
    (entries, shared) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        shared.unobserve(entry.target);
        onApproach.get(entry.target)?.();
        onApproach.delete(entry.target);
      }
    },
    { rootMargin: "480px 0px" },
  );
  onApproach.set(element, reveal);
  observer.observe(element);
  return () => {
    observer?.unobserve(element);
    onApproach.delete(element);
  };
}

export function NearViewport({
  children,
  className,
}: {
  children: ReactNode;
  className: string;
}) {
  const [shown, show] = useState(false);
  const watch = useCallback((node: HTMLSpanElement | null) => {
    if (node) return observe(node, () => show(true));
  }, []);
  return (
    <span ref={shown ? undefined : watch} className={className}>
      {shown ? children : <noscript>{children}</noscript>}
    </span>
  );
}
