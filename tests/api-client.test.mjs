import assert from "node:assert/strict";
import test from "node:test";
import { buildApiUrl } from "../src/lib/apiClient.ts";

test("API URL builder encodes query values and preserves false flags", () => {
  const url = new URL(
    buildApiUrl(
      "/tags",
      { query: "# community event", autocomplete: false },
      "https://api.example.test/v1/",
    ),
  );

  assert.equal(url.pathname, "/v1/tags");
  assert.equal(url.searchParams.get("query"), "# community event");
  assert.equal(url.searchParams.get("autocomplete"), "false");
});

test("API URL builder emits array parameters as repeated keys", () => {
  const url = new URL(
    buildApiUrl("/event", { included_tags: [3, 8] }, "https://api.example.test/v1"),
  );

  assert.deepEqual(url.searchParams.getAll("included_tags"), ["3", "8"]);
});
