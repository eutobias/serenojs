# Changelog

All notable changes to this project. Newest entry on top.

### Changed — 2026-12-16

- Added `scripts/version.mjs` and `version:patch`/`version:minor`/`version:major`/`version:bump` scripts that bump both published packages, update the starter dependency spec and refresh the lockfile without requiring a clean git tree.

### Security — 2026-12-16

- Updated dependencies to clear all `pnpm audit`/OSV advisories: `react`/`react-dom`/`react-server-dom-webpack` 19.3.1, `hono` 4.13.27, `vite` 8.4.4, plus patched transitive `@hono/node-server`, `source-map-js`, `fast-uri` and `terser`.
- Starter showcase page now only renders `object-list` links with `http:`/`https:` URLs, blocking `javascript:` and other unsafe schemes.
- Admin panel shows a persistent reminder banner while the seeded admin password has not been changed in the database (`auth_users.password_changed_at` is null).
- Hardened admin login and auth: scrypt password hashing/verification is async (no event-loop blocking per request), the admin `next` redirect only accepts same-origin paths, and admin HTML now sends a nonce CSP plus clickjacking/referrer/permissions headers.
- Added a configurable request body limit (default 10 MiB, `ADMIN_BODY_LIMIT_MAX_BYTES`) for CMS routes, with media uploads still bounded by the field `maxSize` and gzip backup output capped; admin asset path check now requires a path separator.
- Added per-IP fixed-window rate limiting across all routes (default 600 req/min, configurable via `rateLimit` / `ADMIN_RATE_LIMIT_*`; in-memory, no new dependency).

### Changed — 2026-06-16

- The starter template now ships a `showcase` collection with one field of
  every type, and its public page demonstrates the schema instead of a todo
  list. `@eutobias/serenojs` is bumped to `0.1.4` so the template can use
  `object-list` and `richtext`; publish `@eutobias/serenojs@0.1.4` before
  `create-start-serenojs`.

### Added — 2026-06-16

- New `object-list` field type: an ordered JSON array of objects with
  schema-defined primitive subfields, including admin add/remove/reorder,
  validation and backup inference.
- New `richtext` field type: Markdown stored as text, edited with
  `@github/markdown-toolbar-element` and previewed with a sanitized
  `marked`/`dompurify` renderer. The editor bar shows Write/Preview tabs on
  the left and icon-only formatting buttons on the right.
