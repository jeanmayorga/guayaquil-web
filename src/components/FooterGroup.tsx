"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export function FooterGroup({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div
      className="footer-group border-b border-white/15 sm:border-0"
      data-open={open}
    >
      <h2 className="relative flex min-h-14 items-center gap-2 text-xl sm:mb-3 sm:min-h-0">
        {icon}
        <span>{title}</span>
        <button
          type="button"
          className="absolute inset-0 hidden items-center justify-between pl-7"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          {title}
          <ChevronDown
            size={18}
            aria-hidden
            className={open ? "rotate-180" : ""}
          />
        </button>
      </h2>
      <ul id={id} className="pb-3 pl-7 text-[15px] sm:p-0">
        {children}
      </ul>
    </div>
  );
}
