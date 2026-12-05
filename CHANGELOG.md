# Changelog

All notable changes to this project. Newest entry on top.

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
