import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const originalCwd = process.cwd();
const dir = mkdtempSync(join(tmpdir(), "serenojs-body-limit-"));
mkdirSync(join(dir, "public", "files"), { recursive: true });
process.chdir(dir);
process.env.ADMIN_DB_PATH = join(dir, "test.db");
process.env.ADMIN_EMAIL = "admin@test.local";
process.env.ADMIN_PASSWORD = "test-password";
process.env.ADMIN_BACKUP = "false";

const { configureCms } = await import("../dist/runtime.js");
const { createCmsApp } = await import("../dist/server/app.js");

const posts = {
  slug: "posts",
  label: "Posts",
  access: { read: "public", create: "private", update: "private", delete: "private" },
  fields: [
    { name: "title", label: "Title", type: "text", localized: false },
    {
      name: "cover",
      label: "Cover",
      type: "media",
      accept: ["image/png"],
      maxSize: 1024,
    },
  ],
};

configureCms({
  collections: [posts],
  api: { path: "/api" },
  auth: { path: "/auth" },
  db: { path: process.env.ADMIN_DB_PATH },
  backup: { enabled: false },
  admin: { enabled: false },
  bodyLimit: { maxSize: 128 },
});

const app = createCmsApp();
const request = (path, init) => app.request(`http://localhost${path}`, init);

function cookiesFrom(response) {
  const values =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [response.headers.get("set-cookie")].filter(Boolean);
  return values.map((value) => value.split(";")[0]).join("; ");
}

after(() => {
  try {
    process.chdir(originalCwd);
  } catch {
    // Ignore.
  }
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // Ignore open SQLite handles.
  }
});

test("enforces the configured body limit and keeps media uploads working", async () => {
  const login = await request("/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "admin@test.local", password: "test-password" }),
  });
  assert.equal(login.status, 200);
  const cookie = cookiesFrom(login);

  const tooBig = await request("/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "admin@test.local",
      password: "test-password",
      padding: "x".repeat(200),
    }),
  });
  assert.equal(tooBig.status, 413);
  assert.match((await tooBig.json()).message, /muito grande/);

  const form = new FormData();
  form.append("file", new File([new Uint8Array(500)], "cover.png", { type: "image/png" }));
  const upload = await request("/media?collection=posts&field=cover", {
    method: "POST",
    headers: { cookie },
    body: form,
  });
  assert.equal(upload.status, 201);
});
