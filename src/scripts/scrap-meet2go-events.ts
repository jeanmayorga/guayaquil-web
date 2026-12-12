import { saleStart, withOrganizer } from "../lib/event-source";
import { pathToFileURL } from "node:url";
import { writer } from "./writer";

interface Response {
  data: {
    slug: string;
    name: string;
    cover_image: string;
    organizer?: { name?: string } | null;
    start_date: string;
    end_date: string;
    start_time: string;
    end_time: string;
    description: string; //
    information: string; //
    important_information: string; //
    venue: {
      name: string;
      city: string; //
      address: string; //
    };
    tickets: {
      start_selling_date?: string | null;
      sale_price: number;
      sale_price_name: string;
      name: string | undefined;
      description: string;
    }[];
  }[];
}

async function getEventsFromCity(
  city: string,
  page: number,
  signal: AbortSignal,
) {
  const baseUrl = "https://app.meet2go.com/items/events";
  const now = new Date();
  const ecuadorDate = new Date(now.getTime() - 5 * 60 * 60 * 1000);

  const queryParams = new URLSearchParams({
    fields:
      "slug,name,cover_image,start_date,end_date,start_time,end_time,venue.name,venue.city,venue.address,description,information,important_information,tickets.sale_price,tickets.sale_price_name,tickets.description,tickets.name,tickets.start_selling_date,organizer.name",
    limit: "50",
    sort: "start_date,slug",
    page: String(page),
    "filter[end_date][_gte]": ecuadorDate.toISOString(),
    "filter[status][_eq]": "published",
    "filter[venue][city][_in]": city,
  });

  const headers = {
    accept: "*/*",
    "accept-language": "es-ES,es;q=0.9,en;q=0.8",
    priority: "u=1, i",
    "sec-ch-ua":
      '"Chromium";v="128", "Not;A=Brand";v="24", "Google Chrome";v="128"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"macOS"',
    "sec-fetch-dest": "empty",
    "sec-fetch-mode": "cors",
    "sec-fetch-site": "same-site",
    Referer: "https://www.meet2go.com/",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };

  const request = await fetch(`${baseUrl}?${queryParams.toString()}`, {
    headers,
    body: null,
    method: "GET",
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
  });
  if (!request.ok) throw new Error("Meet2Go HTTP " + request.status);
  const response = (await request.json()) as Response;
  return response.data;
}

export async function collectMeet2Go() {
  const signal = AbortSignal.timeout(80000);
  const events: Response["data"] = [];
  const seen = new Set<string>();
  for (let page = 1; page <= 40; page++) {
    const batch = await getEventsFromCity(
      "GUAYAQUIL,Guayaqul,Guayaquil,guayaquil,Samborondón,Samborondon,samborondon",
      page,
      signal,
    );
    const before = seen.size;
    for (const item of batch) {
      if (!seen.has(item.slug)) {
        events.push(item);
        seen.add(item.slug);
      }
    }
    if (batch.length < 50) break;
    if (page === 40 || seen.size === before)
      throw Error("Paginación incompleta de Meet2Go");
  }
  const mapped = events.map((m2gEvent) => {
    console.log(
      `meet2go: ${m2gEvent.start_date} ${m2gEvent.start_time} ${m2gEvent.name}`,
    );

    const tickets = m2gEvent.tickets.map((ticket) => {
      return {
        title: ticket.sale_price_name,
        price: ticket.sale_price,
        validFrom: saleStart(ticket.start_selling_date, true),
        name: ticket.name,
        description: ticket.description,
      };
    });

    return {
      cover_image: `https://d20zx9sjn15rrf.cloudfront.net/assets/${m2gEvent.cover_image}?width=350&format=auto&quality=100`,
      name: m2gEvent.name,
      slug: `m2g-${m2gEvent.slug}`,
      url: `https://www.meet2go.com/ev/${m2gEvent.slug}`,
      start_date: m2gEvent.start_date,
      end_date: m2gEvent.end_date,
      start_time: m2gEvent.start_time,
      end_time: m2gEvent.end_time,
      start_at: `${m2gEvent.start_date} ${m2gEvent.start_time}`,
      end_at: `${m2gEvent.end_date} ${m2gEvent.end_time}`,
      location_name: `${m2gEvent.venue.address}, ${m2gEvent.venue.name}, ${m2gEvent.venue.city}`,
      description: m2gEvent.description,
      information: withOrganizer(
        [m2gEvent.information, m2gEvent.important_information]
          .filter(Boolean)
          .join("\n") || null,
        m2gEvent.organizer?.name,
      ),
      tickets,
      last_updated: new Date().toISOString(),
    };
  });

  if (!mapped.length) throw new Error("Meet2Go no devolvió eventos");

  return mapped;
}

export default async function main(dry = false) {
  const mapped = await collectMeet2Go();
  if (dry) return mapped.length;
  const data = await writer.from("events").upsert(mapped, {
    ignoreDuplicates: false,
    onConflict: "slug",
    count: "estimated",
  });

  if (data.error) {
    throw data.error;
  }

  console.log(`meet2go: scrap ${mapped.length} upsert ${data.count}`);

  return mapped.length;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.includes("--dry-run")).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
