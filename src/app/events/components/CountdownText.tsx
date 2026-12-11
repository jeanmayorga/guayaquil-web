"use client";

import { Badge } from "@/components/badge";
import { ClockIcon } from "@/components/icons";
import { useEffect, useState } from "react";
import { eventDate } from "../calendar";

export function CountdownText({ startAt, endAt }: { startAt: string; endAt: string }) {
  const [now, setNow] = useState<number | null>(null);
  const start = +eventDate(startAt);
  const end = +eventDate(endAt);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= end) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [end]);

  if (now === null || now >= end) return null;
  const seconds = Math.ceil((start - now) / 1000);
  const remaining = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(t => String(t).padStart(2, "0")).join(":");
  return (
    <Badge>
      <ClockIcon className="w-4 h-4" />
      {seconds <= 0 ? "En curso" : "Empieza en " + remaining}
    </Badge>
  );
}
