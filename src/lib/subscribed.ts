import "server-only";
import { cache } from "react";
import { getSession } from "@/lib/session";
import { isExpired } from "@/lib/tokens";

/**
 * Which events / site accounts / tags the logged-in user is subscribed to.
 * Used to give every heart the right start state when a page renders.
 *
 *   GET /users/me/events, /users/me/site_accounts  -> [{ id, notify }]
 *   GET /users/me/tags                              -> { tags: [{ id, name, parent }] }
 *
 * - Logged out (or access token expired): all sets are empty -> hearts start unfilled.
 */

const API = process.env.API_URL ?? "https://api.makeascene.social/v1";
const PAGE_SIZE = 100; 

type IdItem = { id: number };

async function fetchIds(path: string, token: string, pick: (json: unknown) => IdItem[]) {
    try {
        const res = await fetch(`${API}${path}?page_size=${PAGE_SIZE}`, {

        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",

        });
        if (!res.ok) return new Set<number>();
            return new Set(pick(await res.json()).map((item) => item.id));
    } 
    catch {
        return new Set<number>();
    }
}

export const getSubscriptions = cache(async () => {

    const none = new Set<number>();
    const token = await getSession();
    
    if (!token || isExpired(token)) return { events: none, siteAccounts: none, tags: none };

    const [events, siteAccounts, tags] = await Promise.all([

        fetchIds("/users/me/events", token, (j) => j as IdItem[]),
        fetchIds("/users/me/site_accounts", token, (j) => j as IdItem[]),
        fetchIds("/users/me/tags", token, (j) => (j as { tags: IdItem[] }).tags),
        
    ]);
    return { events, siteAccounts, tags };
});