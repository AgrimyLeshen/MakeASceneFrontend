// Same-origin BFF for filter autocomplete; delegates upstream search to SearchAPI.
import { NextResponse, type NextRequest } from "next/server";
import { apiJson } from "@/lib/apiClient";
import { findLocations, findTags } from "@/lib/SearchAPI";

const MAX_RESULTS = 8;
type SearchItem = { id: string; name: string };

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const kind = searchParams.get("kind");
  const query = (searchParams.get("q") ?? "").trim().slice(0, 100);

  try {
    if (kind === "tags") {
      const tags = await findTags(query);
      const items: SearchItem[] = tags
        .slice(0, MAX_RESULTS)
        .map((tag) => ({ id: `tag:${tag.id}`, name: tag.name }));
      return NextResponse.json(items);
    }

    if (kind === "locations") {
      const locations = await findLocations(query);
      const items: SearchItem[] = locations
        .slice(0, MAX_RESULTS)
        .map((location) => ({
          id: `loc:${location.id}`,
          name: location.formatted || location.name || location.id,
        }));
      return NextResponse.json(items);
    }

    if (kind === "names") {
      const ids = (searchParams.get("ids") ?? "")
        .split(",")
        .filter((id) => /^tag:\d+$/.test(id))
        .map((id) => Number(id.slice(4)))
        .filter(Number.isSafeInteger)
        .slice(0, 20);

      const entries = await Promise.all(
        ids.map(async (id) => {
          try {
            const tag = await apiJson<{ name: string }>(`/tags/${id}`, {}, {
              next: { revalidate: 3600 },
            });
            return [`tag:${id}`, tag.name] as const;
          } catch {
            return null;
          }
        }),
      );

      return NextResponse.json(
        Object.fromEntries(entries.filter((entry) => entry !== null)),
      );
    }
  } catch (error) {
    console.error("[filter-search] request failed", { kind, error });
    return NextResponse.json({ error: "search_failed" }, { status: 502 });
  }

  return NextResponse.json({ error: "bad_request" }, { status: 400 });
}
