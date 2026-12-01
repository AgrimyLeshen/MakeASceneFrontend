"use server";

import { getRefreshToken, getSession, setSession, clearSession } from "@/lib/session"; // your server-only cookie helpers
import { isExpired, refreshTokens } from "@/lib/tokens";

/**
 * Subscribe / unsubscribe (the "heart") – ONE server action for every kind of heart:
 *
 *   POST   /users/me/<kind>/{id}   subscribe
 *   DELETE /users/me/<kind>/{id}   unsubscribe
 */

const API = process.env.API_URL ?? "https://api.makeascene.social/v1";

const KINDS = ["events", "site_accounts", "tags"] as const;

export type SubscriptionKind = (typeof KINDS)[number];

export type SubscriptionResult =
  | { ok: true }
  | { ok: false; reason: "unauthenticated" | "not-found" | "error" };

/**
 * A valid access token, or null when the user is logged out.
 */
async function getAccessToken(force = false): Promise<string | null> {

    const access = await getSession();
    if (!force && access && !isExpired(access)) return access;

    const refresh = await getRefreshToken();
    if (!refresh || isExpired(refresh)) return null;

    const tokens = await refreshTokens(refresh);
    if (!tokens) {
        await clearSession();
        return null;
    }
    await setSession(tokens);
    return tokens.access_token;
}

const call = async (kind: SubscriptionKind, id: number, subscribe: boolean, token: string) => {
    const method = subscribe ? "POST" : "DELETE";

    const res = await fetch(`${API}/users/me/${kind}/${id}`, {
        method,
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store", // never cache a mutation
    });

    console.log("[subscribe]", method, `/users/me/${kind}/${id}`, "→", res.status);
    return res;
};

export async function setSubscription(kind: SubscriptionKind,id: number,subscribe: boolean): Promise<SubscriptionResult> {

    // Server Actions are public endpoints: never trust the arguments.
    // (kind ends up in the URL, so it must come from the allow-list.)
    if (!KINDS.includes(kind) || !Number.isInteger(id)) return { ok: false, reason: "error" };

    let token = await getAccessToken();
    if (!token) return { ok: false, reason: "unauthenticated" };

    let res = await call(kind, id, subscribe, token);

    // token not expired by its exp claim but rejected anyway -> refresh once and retry
    if (res.status === 401) {
        token = await getAccessToken(true);
        if (!token) return { ok: false, reason: "unauthenticated" };
        res = await call(kind, id, subscribe, token);
    }

    if (res.ok) return { ok: true };
    if (res.status === 401) return { ok: false, reason: "unauthenticated" };
    if (res.status === 404) return { ok: false, reason: "not-found" };
    return { ok: false, reason: "error" };
}