"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Route } from "next";
import { useRouter, useSearchParams } from "next/navigation";
import FilterList from "./FilterList";
import FilterSearch from "./FilterSearch";
import type { FilterData, FilterState, Mark, Selection } from "./Filter";
import Dropdown from "@/components/shared/Dropdown";
import DateField from "@/components/shared/DataField";
import { useFilterPools } from "./FilterDataProvider";
import { setFilterMark } from "@/lib/marks";

/**
 * The filter sidebar. Two kinds of state, two homes:
 *
 *  - include / exclude (+ dates)  -> the URL:  ?include=tag:3,tag:7&exclude=tag:9&from=...
 *    Part of the SEARCH, no login needed. Changing them re-renders the page, which reads them again.
 *  - subscribe / unsubscribe / block / unblock -> the backend (Server Action), saved for the user. Login needed.
 *    The UI changes immediately and is corrected if the server says otherwise.
 *
 * Where the lists come from (nothing is pre-filled with "all tags"):
 *  - Subscribed / Blocked: what the user saved (fetched in the layout) + what they change in this session
 *  - What? / Where?:       filters that are included / excluded (URL) or picked from a search dropdown
 *  - The search fields ask the backend for the best matches and show them as filter rows
 */

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

export type SectionId = "subscribed" | "where" | "when" | "what" | "blocked";

export const ALL_SECTIONS: SectionId[] = ["subscribed", "where", "when", "what", "blocked"];

export interface FilterContentProps {
  sections?: SectionId[];
}

export const isDateRangeValid = (from: string, till: string) => !from || !till || from <= till;

type Item = { id: string; name: string };

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="border-b border-white/10 pb-1 text-center text-[15px] font-semibold text-text">{title}</h3>
      {children}
    </section>
  );
}

const idSet = (v: string | null) => new Set((v ?? "").split(",").filter(Boolean));
const collator = new Intl.Collator("de", { sensitivity: "base", numeric: true });
const byName = (a: Item, b: Item) => collator.compare(a.name, b.name);

/* ------------------------------------------------------------------ */
/* FilterContent                                                      */
/* ------------------------------------------------------------------ */

export default function FilterContent({ sections = ALL_SECTIONS }: FilterContentProps) {
  const router = useRouter();
  const params = useSearchParams();
  const { tags, locations } = useFilterPools();

  /* ---------------- URL ---------------- */

  // Changes params, keeps all the others; null / "" removes one.
  // Reads the LIVE url on purpose: it is also called after an await, where `params` would be stale.
  const setParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const qs = next.toString();
    if (qs === window.location.search.replace(/^\?/, "")) return;
    router.replace(`${window.location.pathname}${qs ? `?${qs}` : ""}` as Route, { scroll: false });
  };

  /** include / exclude of one filter. Blocked filters are derived (always excluded), not stored. */
  const applySelection = (id: string, selection: Selection, mark: Mark) => {
    const live = new URLSearchParams(window.location.search);
    const inc = idSet(live.get("include"));
    const exc = idSet(live.get("exclude"));
    inc.delete(id);
    exc.delete(id);
    if (mark !== "blocked") {
      if (selection === "include") inc.add(id);
      if (selection === "exclude") exc.add(id);
    }
    setParams({ include: [...inc].join(",") || null, exclude: [...exc].join(",") || null });
  };

  const included = idSet(params.get("include"));
  const excluded = idSet(params.get("exclude"));

  /* ---------------- names ---------------- */

  // the URL only holds ids; names come from the saved lists, from search results, or from a lookup
  const poolNames = Object.fromEntries([...tags, ...locations].map((f) => [f.id, f.name]));
  const [learned, setLearned] = useState<Record<string, string>>({});
  const learn = (items: Item[]) =>
    setLearned((l) => ({ ...l, ...Object.fromEntries(items.map((i) => [i.id, i.name])) }));

  const nameOf = (id: string) => learned[id] ?? poolNames[id] ?? (id.startsWith("loc:") ? "Location" : "Tag");
  const item = (id: string): Item => ({ id, name: nameOf(id) });

  /* ---------------- marks: subscribed / blocked (backend) ---------------- */

  const marksFromLists = () => {
    const result: Record<string, Mark> = {};
    for (const f of [...tags, ...locations]) if (f.mark && f.mark !== "none") result[f.id] = f.mark;
    return result;
  };

  const [marks, setMarks] = useState<Record<string, Mark>>(marksFromLists);

  // fresh data from the server (e.g. after a login) replaces the local copy
  const signature = JSON.stringify(marksFromLists());
  const [seenSignature, setSeenSignature] = useState(signature);
  if (seenSignature !== signature) {
    setSeenSignature(signature);
    setMarks(marksFromLists());
  }

  const markOf = (id: string): Mark => marks[id] ?? "none";
  const pending = useRef(new Set<string>()); // one request per filter at a time

  const changeMark = async (id: string, from: Mark, to: Mark, selectionAfter: Selection) => {
    if (pending.current.has(id)) return;
    pending.current.add(id);

    setMarks((m) => ({ ...m, [id]: to })); // optimistic
    try {
      const result = await setFilterMark(id, from, to);
      setMarks((m) => ({ ...m, [id]: result.mark })); // what the backend really has now

      if (result.ok) {
        applySelection(id, selectionAfter, result.mark); // the selection follows only after the mark worked
      } else if (result.reason === "unauthenticated") {
        router.push(`/login?from=${encodeURIComponent(window.location.pathname + window.location.search)}` as Route);
      }
    } catch {
      setMarks((m) => ({ ...m, [id]: from }));
    } finally {
      pending.current.delete(id);
    }
  };

  /* ---------------- one handler for every <Filter /> ---------------- */

  const stateOf = (id: string): FilterState => {
    const mark = markOf(id);
    if (mark === "blocked") return { mark, selection: "exclude" }; // blocked filters are always excluded
    const selection: Selection = included.has(id) ? "include" : excluded.has(id) ? "exclude" : "none";
    return { mark, selection };
  };

  const handleFilterChange = (id: string, next: FilterState) => {
    const current = stateOf(id);
    if (next.mark !== current.mark) {
      void changeMark(id, current.mark, next.mark, next.selection); // needs the backend (and a login)
    } else {
      applySelection(id, next.selection, next.mark); // include / exclude: URL only, no login
    }
  };

  /* ---------------- picked from a search dropdown ---------------- */

  // Filters the user touched in a dropdown stay in the What? / Where? list, even when set back to "none".
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const handlePickedChange = (id: string, next: FilterState) => {
    setPicked((p) => new Set(p).add(id));
    handleFilterChange(id, next);
  };

  /* ---------------- lists per section ---------------- */

  const withState = (items: Item[]): FilterData[] => items.map((i) => ({ ...i, ...stateOf(i.id) }));

  const activeIds = [...new Set([...included, ...excluded, ...picked])];
  const idsWithMark = (m: Mark) => Object.keys(marks).filter((id) => marks[id] === m);

  const subscribedItems = idsWithMark("subscribed").map(item).sort(byName);
  const blockedItems = idsWithMark("blocked").map(item).sort(byName);
  const whatItems = activeIds.filter((id) => id.startsWith("tag:") && markOf(id) !== "blocked").map(item).sort(byName);
  const whereItems = activeIds.filter((id) => id.startsWith("loc:") && markOf(id) !== "blocked").map(item).sort(byName);

  // tag ids from the URL that nobody knows the name of yet (e.g. after a reload) -> look them up once
  const unknownTags = activeIds.filter((id) => id.startsWith("tag:") && !learned[id] && !poolNames[id]).join(",");
  useEffect(() => {
    if (!unknownTags) return;
    let cancelled = false;
    fetch(`/api/filter-search?kind=names&ids=${encodeURIComponent(unknownTags)}`)
      .then((res) => (res.ok ? res.json() : {}))
      .then((names: Record<string, string>) => !cancelled && setLearned((l) => ({ ...l, ...names })))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [unknownTags]);

  /* ---------------- dates ---------------- */

  const from = params.get("from") ?? "";
  const till = params.get("till") ?? "";
  const rangeInvalid = !isDateRangeValid(from, till);

  const show = (id: SectionId) => sections.includes(id);

  return (
    <div className="flex flex-col gap-6 text-text">
      <h2 className="text-xl font-bold">Filter</h2>

      {/* ---------------- Subscribed ---------------- */}
      {show("subscribed") && (
        <Section title="Subscribed">
          <Dropdown label="Initiatives" />
          <Dropdown label="Tags" defaultOpen>
            <FilterList filters={withState(subscribedItems)} onFilterChange={handleFilterChange} />
          </Dropdown>
        </Section>
      )}

      {/* ---------------- Where? ---------------- */}
      {show("where") && (
        <Section title="Where?">
          <Dropdown label="Tags" defaultOpen>
            <FilterList filters={withState(whereItems)} onFilterChange={handleFilterChange} />
          </Dropdown>
          <Dropdown label="Details" />
          <FilterSearch
            kind="locations"
            placeholder="Other locations"
            withState={withState}
            onFilterChange={handlePickedChange}
            onResults={learn}
          />
        </Section>
      )}

      {/* ---------------- When? ---------------- */}
      {show("when") && (
        <Section title="When?">
          <Dropdown label="Time Interval" defaultOpen />
          <DateField label="From" value={from} max={till || undefined} invalid={rangeInvalid} onChange={(v) => setParams({ from: v || null })} />
          <span className="text-[13px] text-text-muted">till</span>
          <DateField label="Till" value={till} min={from || undefined} invalid={rangeInvalid} onChange={(v) => setParams({ till: v || null })} />
          {rangeInvalid && (
            <p role="alert" className="text-[11px] text-notification">
              The start date must not be after the end date.
            </p>
          )}
        </Section>
      )}

      {/* ---------------- What? ---------------- */}
      {show("what") && (
        <Section title="What?">
          <Dropdown label="Tags" defaultOpen>
            <FilterList filters={withState(whatItems)} onFilterChange={handleFilterChange} />
          </Dropdown>
          <Dropdown label="Details" />
          <FilterSearch
            kind="tags"
            placeholder="Other tags"
            withState={withState}
            onFilterChange={handlePickedChange}
            onResults={learn}
          />
        </Section>
      )}

      {/* ---------------- Blocked ---------------- */}
      {show("blocked") && (
        <Section title="Blocked">
          <Dropdown label="Initiatives" />
          <Dropdown label="Tags" defaultOpen>
            <FilterList filters={withState(blockedItems)} onFilterChange={handleFilterChange} />
          </Dropdown>
        </Section>
      )}
    </div>
  );
}