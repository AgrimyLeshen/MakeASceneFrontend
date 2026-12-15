"use server";
// Server Actions for user data mutations; validate arguments and use authedFetch.

import { authedFetch } from "@/lib/authedFetch";
import type { Mark } from "@/components/forms/Filter";

const SUBSCRIPTION_KINDS = ["events", "site_accounts", "tags"] as const;
export type SubscriptionKind = (typeof SUBSCRIPTION_KINDS)[number];

export type SubscriptionResult =
  | { ok: true }
  | { ok: false; reason: "unauthenticated" | "not-found" | "error" };

export type MarkResult =
  | { ok: true; mark: Mark }
  | { ok: false; reason: "unauthenticated" | "unsupported" | "error"; mark: Mark };

export async function setSubscription(
  kind: SubscriptionKind,
  id: number,
  subscribe: boolean,
): Promise<SubscriptionResult> {
  if (!SUBSCRIPTION_KINDS.includes(kind) || !Number.isInteger(id)) {
    return { ok: false, reason: "error" };
  }

  const response = await authedFetch(
    `/users/me/${kind}/${id}`,
    subscribe ? "POST" : "DELETE",
    { canRefresh: true },
  );
  if (!response) return { ok: false, reason: "unauthenticated" };
  if (response.ok) return { ok: true };
  if (response.status === 401) return { ok: false, reason: "unauthenticated" };
  if (response.status === 404) return { ok: false, reason: "not-found" };
  return { ok: false, reason: "error" };
}

function routesFor(id: string): { subscribe: string; block?: string } | null {
  if (id.startsWith("tag:")) {
    const number = Number(id.slice(4));
    return Number.isSafeInteger(number) && number > 0
      ? { subscribe: `/users/me/tags/${number}`, block: `/users/me/tags/block/${number}` }
      : null;
  }
  if (id.startsWith("loc:") && id.length > 4) {
    return { subscribe: `/users/me/locations/${encodeURIComponent(id.slice(4))}` };
  }
  return null;
}

export async function setFilterMark(
  id: string,
  from: Mark,
  to: Mark,
): Promise<MarkResult> {
  const routes = routesFor(id);
  const marks: Mark[] = ["none", "subscribed", "blocked"];
  if (!routes || !marks.includes(from) || !marks.includes(to)) {
    return { ok: false, reason: "error", mark: from };
  }
  if (to === "blocked" && !routes.block) {
    return { ok: false, reason: "unsupported", mark: from };
  }

  const steps: ["POST" | "DELETE", string][] = [];
  if (from === "subscribed") steps.push(["DELETE", routes.subscribe]);
  if (from === "blocked" && routes.block) steps.push(["DELETE", routes.block]);
  if (to === "subscribed") steps.push(["POST", routes.subscribe]);
  if (to === "blocked" && routes.block) steps.push(["POST", routes.block]);

  let current: Mark = from;
  for (const [method, path] of steps) {
    const response = await authedFetch(path, method, { canRefresh: true });
    if (!response) return { ok: false, reason: "unauthenticated", mark: current };
    if (!response.ok) {
      return {
        ok: false,
        reason: response.status === 401 ? "unauthenticated" : "error",
        mark: current,
      };
    }
    current = method === "DELETE" ? "none" : to;
  }

  return { ok: true, mark: to };
}
