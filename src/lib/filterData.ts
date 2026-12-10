import "server-only";
import { cache } from "react";
import type { FilterData, Mark } from "@/components/forms/Filter";
import { authedFetch } from "@/lib/authedFetch";

/**
 * What the filter sidebar starts with: ONLY what the user saved in the backend.
 *   tags       GET /users/me/tags (subscribed)  +  GET /users/me/tags/block (blocked)
 *   locations  GET /users/me/locations (subscribed)
 * Everything else gets into the sidebar through the search fields (see FilterSearch).
 * Loaded once per request in the root layout. Logged out: empty.
 */

const PAGE_SIZE = 100;

type ApiTag = { id: number; name: string };
type ApiLocation = { id: string; name?: string; formatted?: string };

const tagList = (raw: unknown): ApiTag[] =>
  Array.isArray(raw) ? raw : (raw as { tags?: ApiTag[] } | null)?.tags ?? [];

async function mine(path: string): Promise<unknown> {
  try {
    const res = await authedFetch(`${path}?page_size=${PAGE_SIZE}`, "GET", { canRefresh: false });
    return res?.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export const getFilterPools = cache(async (): Promise<{ tags: FilterData[]; locations: FilterData[] }> => {
  const [subscribed, blocked, myLocations] = await Promise.all([
    mine("/users/me/tags"),
    mine("/users/me/tags/block"),
    mine("/users/me/locations"),
  ]);

  const tag = (t: ApiTag, mark: Mark): FilterData => ({ id: `tag:${t.id}`, name: t.name, mark });

  const tags = [...tagList(subscribed).map((t) => tag(t, "subscribed")), ...tagList(blocked).map((t) => tag(t, "blocked"))];

  const locations: FilterData[] = ((myLocations as { locations?: ApiLocation[] } | null)?.locations ?? []).map(
    (l) => ({ id: `loc:${l.id}`, name: l.name ?? l.formatted ?? l.id, mark: "subscribed" })
  );

  return { tags, locations };
});