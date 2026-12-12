"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

// Los enlaces secundarios se preparan al recibir el foco o el puntero.
// La agenda principal puede precargarse desde el primer momento.
export function IntentLink({
  eager = false,
  onMouseEnter,
  onFocus,
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "prefetch" | "href"> & {
  href: string;
  eager?: boolean;
}) {
  const [intent, setIntent] = useState(false);
  return (
    <Link
      {...props}
      href={href}
      prefetch={!href.startsWith("#") && (intent || eager) ? null : false}
      onMouseEnter={(e) => {
        setIntent(true);
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        setIntent(true);
        onFocus?.(e);
      }}
    />
  );
}
