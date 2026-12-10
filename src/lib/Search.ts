// Search domain/API models shared by SearchAPI and search UI components.
import type { Post } from "@/testdata/EventPostData";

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
export type Initiative = SiteAccount & { events: Post[]; subscribed?: boolean };

/** GET /tags item plus a few preview events */
export type Tag = { id: number; name: string; parent?: number | null; events: Post[]; subscribed?: boolean };

export type TagSearchResult = { top: Tag[]; related: Tag[] };