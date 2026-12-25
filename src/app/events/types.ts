export type SaleStatus =
  | "available"
  | "sold_out"
  | "inactive"
  | "postponed"
  | "exchange"
  | "unknown";

export interface EventType {
  source_id?: string | null;
  category?: string | null;
  organizer?: string | null;
  gallery?: string[] | null;
  sale_status?: SaleStatus;
  id: number;
  public_path?: string | null;
  cover_image: string;
  name: string;
  slug: string;
  start_date: string;
  start_time: string;
  start_at: string;
  end_date: string;
  end_time: string;
  end_at: string;
  location_name: string;
  url: string;
  last_updated: string;
  created_at: string;
  description: string | null;
  information: string | null;
  tickets:
    | {
        title: string;
        name?: string;
        description: string;
        price: number;
        validFrom?: string;
        charges?: string;
        soldOut?: boolean;
        session?: string;
        restricted?: boolean;
        note?: string;
      }[]
    | null;
}

export type AlertEvent = Pick<
  EventType,
  | "name"
  | "slug"
  | "public_path"
  | "start_at"
  | "sale_status"
  | "tickets"
  | "organizer"
  | "location_name"
  | "information"
>;
export type EventCard = Pick<
  EventType,
  | "id"
  | "category"
  | "organizer"
  | "name"
  | "slug"
  | "public_path"
  | "location_name"
  | "start_at"
  | "end_at"
  | "cover_image"
  | "created_at"
  | "sale_status"
> & {
  locationPin?: { sector: string; point: [number, number] };
  tickets:
    | Pick<
        NonNullable<EventType["tickets"]>[number],
        | "price"
        | "charges"
        | "soldOut"
        | "restricted"
        | "session"
        | "name"
        | "note"
      >[]
    | null;
};
