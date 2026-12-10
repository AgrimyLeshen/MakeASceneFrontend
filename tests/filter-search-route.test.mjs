import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const routeFile = fileURLToPath(
  new URL("../src/app/api/filter-search/route.ts", import.meta.url),
);

test("filter search has a registered Next App Router endpoint", () => {
  assert.ok(
    existsSync(routeFile),
    "expected GET /api/filter-search to live under src/app/api/filter-search/route.ts",
  );
});
