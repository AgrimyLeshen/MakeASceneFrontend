export type Selection = "none" | "include" | "exclude";
export type Mark = "none" | "subscribed" | "blocked";

export type FilterState = {
  selection: Selection;
  mark: Mark;
};

/** Resolve a row from its latest parent-provided state (blocked always means excluded). */
export function filterStateFromProps(
  selection?: Selection,
  mark: Mark = "none",
): FilterState {
  if (mark === "blocked") return { mark, selection: "exclude" };
  return { mark, selection: selection ?? "none" };
}

export function mergeFilterMarks(
  poolMarks: Record<string, Mark>,
  localOverrides: Record<string, Mark>,
): Record<string, Mark> {
  return { ...poolMarks, ...localOverrides };
}

/** IDs visible in the What? list: active URL filters plus explicitly picked tags, minus blocked. */
export function getWhatFilterIds(
  included: string[],
  excluded: string[],
  picked: string[],
  marks: Record<string, Mark>,
): string[] {
  return [...new Set([...included, ...excluded, ...picked])].filter(
    (id) => id.startsWith("tag:") && (marks[id] ?? "none") !== "blocked",
  );
}

/** Remove a search-pick after unsubscribe only if it has no active include/exclude state. */
export function removeInactivePick(
  picked: string[],
  id: string,
  mark: Mark,
  selection: Selection,
): string[] {
  if (mark !== "none" || selection !== "none") return picked;
  return picked.filter((pickedId) => pickedId !== id);
}
