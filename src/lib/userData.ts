import "server-only";
// Cached server reads for the current user; root layout passes results to UI providers.

import { cache } from "react";
import type { FilterData, Mark } from "@/components/forms/Filter";
import { authedFetch } from "@/lib/authedFetch";
import { getSession } from "@/lib/session";
import { isExpired } from "@/lib/tokens";

const PAGE_SIZE = 100;

type IdItem = { id: number };
type ApiTag = { id: number; name: string };
type ApiLocation = { id: string; name?: string; formatted?: string };

export interface Organizer {
  id: number;
  creator_id: number;
  name: string;
  picture: string;
  banner: string;
  description: string;
  colors: string[];
  contact: { type: string; adress: string }[];
  layout: {
    "component-type": string;
    data: Record<string, unknown>;
    "layout-variant": number;
  }[];
}

/** Cached per server render so overlapping profile/filter reads share requests. */
const getUserJson = cache(async (path: string): Promise<unknown> => {
  try {
    const response = await authedFetch(
      `${path}?page_size=${PAGE_SIZE}`,
      "GET",
      { canRefresh: false },
    );
    return response?.ok ? await response.json() : null;
  } catch {
    return null;
  }
});

async function fetchIds(path: string, pick: (json: unknown) => IdItem[]) {
  try {
    const json = await getUserJson(path);
    return new Set((json ? pick(json) : []).map((item) => item.id));
  } catch {
    return new Set<number>();
  }
}

export const getSubscriptions = cache(async () => {
  const empty = () => new Set<number>();
  const token = await getSession();
  if (!token || isExpired(token)) {
    return { events: empty(), siteAccounts: empty(), tags: empty() };
  }

  const [events, siteAccounts, tags] = await Promise.all([
    fetchIds("/users/me/events", (json) => json as IdItem[]),
    fetchIds("/users/me/site_accounts", (json) => json as IdItem[]),
    fetchIds("/users/me/tags", (json) => (json as { tags: IdItem[] }).tags),
  ]);

  return { events, siteAccounts, tags };
});

const tagList = (raw: unknown): ApiTag[] =>
  Array.isArray(raw) ? raw : (raw as { tags?: ApiTag[] } | null)?.tags ?? [];

/** Saved tags/locations for the filter panel; logged out users get empty pools. */
export const getFilterPools = cache(async (): Promise<{
  tags: FilterData[];
  locations: FilterData[];
}> => {
  const [subscribed, blocked, savedLocations] = await Promise.all([
    getUserJson("/users/me/tags"),
    getUserJson("/users/me/tags/block"),
    getUserJson("/users/me/locations"),
  ]);

  const toTag = (tag: ApiTag, mark: Mark): FilterData => ({
    id: `tag:${tag.id}`,
    name: tag.name,
    mark,
  });
  const tags = [
    ...tagList(subscribed).map((tag) => toTag(tag, "subscribed")),
    ...tagList(blocked).map((tag) => toTag(tag, "blocked")),
  ];
  const locations: FilterData[] = (
    (savedLocations as { locations?: ApiLocation[] } | null)?.locations ?? []
  ).map((location) => ({
    id: `loc:${location.id}`,
    name: location.name ?? location.formatted ?? location.id,
    mark: "subscribed",
  }));

  return { tags, locations };
});

export async function getUserInitiatives(
  page = 1,
  pageSize = 20,
): Promise<Organizer[]> {
  try {
    const response = await authedFetch(
      `/users/me/site_accounts/owned?page=${page}&pagesize=${pageSize}`,
      "GET",
      { canRefresh: false },
    );
    if (!response?.ok) return [];

    const result = await response.json();
    return Array.isArray(result) ? result : result.data ?? [];
  } catch (error) {
    console.error("Failed to fetch initiatives:", error);
    return [];
  }
}

/** Read-only in Server Components; Proxy refreshes cookies before matched pages render. */
export async function hasValidSession(): Promise<boolean> {
  const access = await getSession();
  return Boolean(access && !isExpired(access));
}
