"use client";
import Link from "next/link";
import { Bell } from "lucide-react";
import { SavePlan, useSaved } from "@/app/events/components/SavePlan";
import { track } from "@/components/analytics";

export function GuideSave({ id, name }: { id: string; name: string }) {
  const saved = useSaved().includes(id);
  return (
    <aside className="my-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-muted px-4 py-3">
      <SavePlan slug={id} name={name} />
      {saved ? (
        <Link className="link-more text-sm" href="/mis-planes" prefetch={false}>
          Ver Mis planes
        </Link>
      ) : (
        <span className="text-sm text-muted-foreground">
          Guarda este plan en tu navegador para volver después.
        </span>
      )}
      <Link
        className="link-more min-h-11 text-sm sm:ml-auto"
        href="/mis-planes#avisos"
        prefetch={false}
        onClick={() => track("guide_weekly_settings")}
      >
        <Bell size={16} aria-hidden />
        Configurar resumen semanal
      </Link>
    </aside>
  );
}
