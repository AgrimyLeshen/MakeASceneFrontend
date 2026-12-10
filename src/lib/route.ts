import { NextResponse, type NextRequest } from "next/server";
import { findLocations, findTags } from "@/lib/SearchAPI";


const API = process.env.API_URL ?? "https://api.makeascene.social/v1";
const MAX_RESULTS = 8;

export async function GET(req: NextRequest) {
  const kind = req.nextUrl.searchParams.get("kind");
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);

  try {
    /* ---- tags (the "What?" category): the backend ranks them, we keep its order ---- */
    if (kind === "tags") {
      const tags = await findTags(q);
      return NextResponse.json(tags.slice(0, MAX_RESULTS).map((t) => ({ id: `tag:${t.id}`, name: t.name })));
    }

    /* ---- locations (the "Where?" category) ---- */
    if (kind === "locations") {
      const locations = await findLocations(q);
      return NextResponse.json(
        locations.slice(0, MAX_RESULTS).map((l) => ({ id: `loc:${l.id}`, name: l.formatted || l.name || l.id }))
      );
    }

    /* ---- names for tag ids that are in the URL but unknown to the sidebar (e.g. after a reload) ---- */
    if (kind === "names") {
      const ids = (req.nextUrl.searchParams.get("ids") ?? "")
        .split(",")
        .filter((id) => id.startsWith("tag:"))
        .map((id) => Number(id.slice(4)))
        .filter(Number.isInteger)
        .slice(0, 20);

      const entries = await Promise.all(
        ids.map(async (n) => {
          const res = await fetch(`${API}/tags/${n}`, { next: { revalidate: 3600 } }).catch(() => null);
          return res?.ok ? ([`tag:${n}`, ((await res.json()) as { name: string }).name] as const) : null;
        })
      );
      return NextResponse.json(Object.fromEntries(entries.filter((e) => e !== null)));
    }
  } catch (error) {
    console.error("[filter-search] failed:", kind, q, error);
    return NextResponse.json([], { status: 502 });
  }

  return NextResponse.json({ error: "bad request" }, { status: 400 });
}