import assert from "node:assert/strict";
import test from "node:test";

const baseUrl = process.env.SESSION_REPRO_URL;

test(
  "root layout handles expired access and invalid refresh cookies without trying to mutate cookies during render",
  { skip: !baseUrl },
  async () => {
    const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const expiredToken = `${encode({ alg: "none", typ: "JWT" })}.${encode({ exp: 1 })}.x`;
    const response = await fetch(baseUrl, {
      headers: { cookie: `access_token=${expiredToken}; refresh_token=invalid` },
    });

    assert.notEqual(response.status, 500);
    const cookieNames = response.headers.getSetCookie().map((cookie) => cookie.split("=", 1)[0]);
    assert.ok(cookieNames.includes("access_token"));
    assert.ok(cookieNames.includes("refresh_token"));
  },
);
