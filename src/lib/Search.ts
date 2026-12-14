// your event type – what EventCard takes
import type { Event } from "@/lib/events"; 

/** GET /site_accounts item, exactly as the API returns it */
export type SiteAccount = {
  id: number;
  creator_id: number;
  name?: string;
  layout: unknown[];
  picture: string;
  banner: string;
  colors: string[];
  contact: { type: string; adress: string }[];
  description: string;
};

/** A site account plus a few preview events */
export type Initiative = SiteAccount & { events: Event[]; subscribed?: boolean };

/** GET /tags item plus a few preview events */
export type Tag = { id: number; name: string; parent?: number | null; events: Event[]; subscribed?: boolean };

export type TagSearchResult = { top: Tag[]; related: Tag[] };