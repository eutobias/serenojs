import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "serenojs-rate-limit-"));
process.env.ADMIN_DB_PATH = join(dir, "test.db");
process.env.ADMIN_BACKUP = "false";

const { configureCms } = await import("../dist/runtime.js");
const { createCmsApp, createCmsMiddleware } = await import("../dist/server/app.js");

const posts = {
  slug: "posts",
  label: "Posts",
  access: { read: "public", create: "private", update: "private", delete: "private" },
  fields: [{ name: "title", label: "Title", type: "text", localized: false }],
};

const config = {
  collections: [posts],
  api: { path: "/api" },
  auth: { path: "/auth" },
  db: { path: process.env.ADMIN_DB_PATH },
  backup: { enabled: false },
  admin: { enabled: false },
  rateLimit: { max: 3, windowSeconds: 60 },
};

after(() => {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // Ignore open SQLite handles.
  }
});

test("limits API routes per IP and returns 429 with Retry-After", async () => {
  configureCms(config);
  const app = createCmsApp();
  const get = (ip) =>
    app.request("http://localhost/api/posts", {
      headers: { "x-forwarded-for": ip },
    });

  for (let i = 0; i < 3; i += 1) {
    assert.equal((await get("203.0.113.10")).status, 200);
  }
  const blocked = await get("203.0.113.10");
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get("Retry-After")) >= 1);
  assert.equal(blocked.headers.get("X-RateLimit-Limit"), "3");

  // A different IP has its own bucket.
  assert.equal((await get("203.0.113.11")).status, 200);
});

test("limits non-CMS routes handled by the Waku middleware", async () => {
  const middleware = createCmsMiddleware(config)();
  const makeContext = (ip) => {
    const raw = new Request("http://localhost/public-page", {
      headers: { "x-forwarded-for": ip },
    });
    return {
      req: {
        url: raw.url,
        raw,
        header: (name) => raw.headers.get(name) ?? undefined,
      },
      env: {},
    };
  };

  let nextCalls = 0;
  for (let i = 0; i < 3; i += 1) {
    const response = await middleware(makeContext("198.51.100.20"), async () => {
      nextCalls += 1;
    });
    assert.equal(response, undefined);
  }
  const blocked = await middleware(makeContext("198.51.100.20"), async () => {
    nextCalls += 1;
  });
  assert.equal(nextCalls, 3);
  assert.equal(blocked.status, 429);
});
