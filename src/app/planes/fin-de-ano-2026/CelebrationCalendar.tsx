"use client";
import { CalendarPlus, Download } from "lucide-react";
import { calendarInvite } from "../../events/invite";
import { domain } from "@/lib/urls";
import { newYearPath, type celebrations } from "@/lib/city/new-year";
import { track } from "@/components/analytics";
export function CelebrationCalendar({
  item,
}: {
  item: (typeof celebrations)[number];
}) {
  const make = () =>
    calendarInvite(
      { name: item.title, location_name: item.venue, slug: item.id },
      item.start,
      item.end,
      domain + newYearPath + "#" + item.id,
    );
  function download() {
    const url = URL.createObjectURL(
      new Blob([make().ics], { type: "text/calendar;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = item.id + ".ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    track("year_end_calendar", { type: "ics", plan: item.id });
  }
  return (
    <details>
      <summary className="sea cursor-pointer py-2 text-sm font-bold">
        Añadir al calendario
      </summary>
      <div className="flex flex-wrap items-center gap-2">
        <a
          className="chip min-h-11"
          href={make().google}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            track("year_end_calendar", { type: "google", plan: item.id })
          }
        >
          <CalendarPlus size={16} aria-hidden />
          Google
        </a>
        <button type="button" className="chip min-h-11" onClick={download}>
          <Download size={16} aria-hidden />
          Apple / Outlook
        </button>
      </div>
    </details>
  );
}
