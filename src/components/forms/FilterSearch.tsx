"use client";
// Browser search calls the same-origin filter-search route, never the backend directly.

import { useEffect, useId, useRef, useState } from "react";
import FilterList from "./FilterList";
import type { FilterData, FilterState } from "./Filter";

type Item = { id: string; name: string };

const MIN_CHARS = 1;
const DELAY = 300; // ms after the last keystroke

const inputBase =
  "w-full rounded-md bg-black/30 px-2 py-1.5 text-[11px] text-text placeholder:text-text-muted focus:outline focus:outline-1 focus:outline-[#cfe3ea]";

/**
 * Search field for tags or locations.
 * Typing asks the backend for the best matches and shows them as real <Filter /> rows in a
 * dropdown beneath the bar, so they can be included / excluded / subscribed / blocked right there.
 * The state of the rows is owned by FilterContent (withState / onFilterChange).
 */
export default function FilterSearch({
  kind,
  placeholder,
  withState,
  onFilterChange,
  onResults,
}: {
  kind: "tags" | "locations";
  placeholder: string;
  withState: (items: Item[]) => FilterData[];
  onFilterChange: (id: string, state: FilterState) => void;
  /** every result list, so the sidebar can remember the names */
  onResults?: (items: Item[]) => void;
}) {
  const [text, setText] = useState("");
  const [results, setResults] = useState<Item[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [open, setOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const request = useRef<AbortController | undefined>(undefined);
  const id = useId();

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      request.current?.abort();
    },
    []
  );

  // click / tap outside closes the dropdown
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const search = (value: string) => {
    setText(value);
    clearTimeout(timer.current);
    request.current?.abort(); // an older answer must never replace a newer one

    const q = value.trim();
    if (q.length < MIN_CHARS) {
      setResults([]);
      setStatus("idle");
      setOpen(false);
      return;
    }

    setStatus("loading");
    setOpen(true);

    timer.current = setTimeout(async () => {
      const controller = new AbortController();
      request.current = controller;
      try {
        const res = await fetch(`/api/filter-search?kind=${kind}&q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        const items: Item[] = res.ok ? await res.json() : [];
        setResults(items);
        onResults?.(items);
        setStatus("done");
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setResults([]);
          setStatus("done");
        }
      }
    }, DELAY);
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-results`}
        aria-autocomplete="list"
        value={text}
        onChange={(e) => search(e.target.value)}
        onFocus={() => status !== "idle" && setOpen(true)}
        placeholder={placeholder}
        className={inputBase}
      />

      {open && (
        <div
          id={`${id}-results`}
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-72 overflow-y-auto rounded-md bg-sidebar p-2 shadow-[0_10px_20px_rgba(0,0,0,0.35)] ring-1 ring-white/10"
        >
          {status === "loading" && results.length === 0 && (
            <p className="px-1 py-2 text-[12px] text-text-muted">Searching…</p>
          )}
          {status === "done" && results.length === 0 && (
            <p className="px-1 py-2 text-[12px] text-text-muted">No results</p>
          )}
          {results.length > 0 && <FilterList filters={withState(results)} onFilterChange={onFilterChange} />}
        </div>
      )}
    </div>
  );
}