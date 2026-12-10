"use server";

import { authedFetch } from "@/lib/authedFetch";

/**Subscribe / block a FILTER (tag or location) – saved for the user in the backend.*/

type Mark = "none" | "subscribed" | "blocked";
const MARKS: Mark[] = ["none", "subscribed", "blocked"];

export type MarkResult =
  | { ok: true; mark: Mark }
  | { ok: false; reason: "unauthenticated" | "unsupported" | "error"; mark: Mark };

function routesFor(id: string): { subscribe: string; block?: string } | null {
  if (id.startsWith("tag:")) {
    const n = Number(id.slice(4));
    return Number.isInteger(n) ? { subscribe: `/users/me/tags/${n}`, block: `/users/me/tags/block/${n}` } : null;
  }
  if (id.startsWith("loc:") && id.length > 4) {
    return { subscribe: `/users/me/locations/${encodeURIComponent(id.slice(4))}` };
  }
  return null;
}

export async function setFilterMark(id: string, from: Mark, to: Mark): Promise<MarkResult> {
  // Server Actions are public endpoints: never trust the arguments
  const routes = routesFor(id);
  if (!routes || !MARKS.includes(from) || !MARKS.includes(to)) return { ok: false, reason: "error", mark: from };
  if (to === "blocked" && !routes.block) return { ok: false, reason: "unsupported", mark: from };

  // undo the old mark first, then apply the new one (subscribed <-> blocked = two requests)
  const steps: ["POST" | "DELETE", string][] = [];
  if (from === "subscribed") steps.push(["DELETE", routes.subscribe]);
  if (from === "blocked" && routes.block) steps.push(["DELETE", routes.block]);
  if (to === "subscribed") steps.push(["POST", routes.subscribe]);
  if (to === "blocked" && routes.block) steps.push(["POST", routes.block]);

  let current: Mark = from;
  for (const [method, path] of steps) {
    const res = await authedFetch(path, method);
    console.log("[mark]", method, path, "→", res ? res.status : "no login");

    if (!res) return { ok: false, reason: "unauthenticated", mark: current };
    if (!res.ok) return { ok: false, reason: res.status === 401 ? "unauthenticated" : "error", mark: current };

    current = method === "DELETE" ? "none" : to; 
  }
  return { ok: true, mark: to };
}