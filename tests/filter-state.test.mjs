import assert from "node:assert/strict";
import test from "node:test";
import {
  getWhatFilterIds,
  filterStateFromProps,
  mergeFilterMarks,
  removeInactivePick,
} from "../src/components/forms/filterState.ts";

test("filter rows reflect changed parent selection and mark values", () => {
  assert.deepEqual(filterStateFromProps("include", "none"), {
    selection: "include",
    mark: "none",
  });
  assert.deepEqual(filterStateFromProps("exclude", "none"), {
    selection: "exclude",
    mark: "none",
  });
  assert.deepEqual(filterStateFromProps("include", "subscribed"), {
    selection: "include",
    mark: "subscribed",
  });
});

test("What list contains URL-selected tags, deduplicated and never blocked", () => {
  assert.deepEqual(
    getWhatFilterIds(
      ["tag:6"],
      ["tag:7"],
      ["tag:6", "tag:8"],
      { "tag:8": "blocked" },
    ),
    ["tag:6", "tag:7"],
  );
});

test("local mark changes override stale server filter pools", () => {
  assert.deepEqual(
    mergeFilterMarks({ "tag:6": "subscribed", "tag:7": "blocked" }, { "tag:6": "none" }),
    { "tag:6": "none", "tag:7": "blocked" },
  );
});

test("unsubscribing removes an unselected search-picked tag from What", () => {
  assert.deepEqual(removeInactivePick(["tag:6", "tag:7"], "tag:6", "none", "none"), ["tag:7"]);
  assert.deepEqual(removeInactivePick(["tag:6"], "tag:6", "none", "include"), ["tag:6"]);
  assert.deepEqual(removeInactivePick(["tag:6"], "tag:6", "subscribed", "none"), ["tag:6"]);
});
