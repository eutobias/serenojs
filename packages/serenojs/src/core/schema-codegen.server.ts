/**
 * Schema source-code generation used by the backup restore routine.
 *
 * The collection descriptors in `src/schemas` are the source of truth for the
 * whole CMS, so a backup stores them and restore writes them back as TypeScript
 * modules. Server-only: uses the filesystem.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { LocaleDef } from "../config.js";
import type { CollectionDef } from "./types.js";

export type BackupSchemas = {
  title: string;
  defaultLocale: string;
  locales: LocaleDef[];
  collections: CollectionDef[];
};

export type SchemaWriteResult = {
  files: number;
  collections: number;
};

const RESERVED_IDENTIFIERS = new Set([
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "debugger",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "function",
  "if",
  "implements",
  "import",
  "in",
  "instanceof",
  "interface",
  "let",
  "new",
  "null",
  "package",
  "private",
  "protected",
  "public",
  "return",
  "static",
  "super",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "typeof",
  "var",
  "void",
  "while",
  "with",
  "yield",
]);

function identifier(raw: string, fallback: string): string {
  let value = raw.replace(/[^a-zA-Z0-9_]/g, "_");
  if (!value) value = fallback;
  if (/^[0-9]/.test(value)) value = `_${value}`;
  if (RESERVED_IDENTIFIERS.has(value)) value = `${value}_`;
  return value;
}

function fileBase(raw: string): string {
  const value = raw.replace(/[^a-zA-Z0-9_-]/g, "_").replace(/^[-_]+/, "");
  return value || "collection";
}

function literal(value: unknown): string {
  return JSON.stringify(value, null, 2) ?? "null";
}

function collectionModule(exportName: string, collection: CollectionDef): string {
  return [
    `import type { CollectionDef } from "@eutobias/serenojs/config";`,
    "",
    `export const ${exportName}: CollectionDef = ${literal(collection)};`,
    "",
  ].join("\n");
}

function localesModule(schemas: BackupSchemas): string {
  return [
    `/** Locale registry restored from a SerenoJS backup. */`,
    "",
    `export type LocaleDef = {`,
    `  code: string;`,
    `  label: string;`,
    `};`,
    "",
    `export const locales: LocaleDef[] = ${literal(schemas.locales)};`,
    "",
    `/** Locale used as fallback and for the seed of legacy single-column data. */`,
    `export const defaultLocale = ${literal(schemas.defaultLocale)};`,
    "",
    `/** Display label for a locale code (falls back to the uppercased code). */`,
    `export function localeLabel(code: string): string {`,
    `  return (`,
    `    locales.find((locale) => locale.code === code)?.label ?? code.toUpperCase()`,
    `  );`,
    `}`,
    "",
  ].join("\n");
}

function indexModule(
  schemas: BackupSchemas,
  entries: { base: string; exportName: string }[],
): string {
  const imports = entries
    .map(({ base, exportName }) => `import { ${exportName} } from "./${base}";`)
    .join("\n");
  const values = entries.map(({ exportName }) => exportName).join(", ");

  return [
    `import type { CollectionDef } from "@eutobias/serenojs/config";`,
    "",
    imports,
    "",
    `export { defaultLocale, localeLabel, locales } from "./locales";`,
    `export type { LocaleDef } from "./locales";`,
    "",
    `/** Title shown across the admin panel. */`,
    `export const schemaTitle = ${literal(schemas.title)};`,
    "",
    `/** Every collection available in the admin/API. */`,
    `export const collections: CollectionDef[] = [${values}];`,
    "",
  ].join("\n");
}

/**
 * Write the backup schemas into `dir` as the conventional starter layout:
 * `index.ts`, `locales.ts` and one module per collection.
 */
export function writeSchemaFiles(
  dir: string,
  schemas: BackupSchemas,
): SchemaWriteResult {
  mkdirSync(dir, { recursive: true });

  const usedFiles = new Set<string>(["index", "locales"]);
  const usedExports = new Set<string>();
  const entries: { base: string; exportName: string }[] = [];

  for (const collection of schemas.collections) {
    const rawBase = fileBase(collection.slug);
    let base = rawBase;
    let suffix = 2;
    while (usedFiles.has(base)) base = `${rawBase}_${suffix++}`;
    usedFiles.add(base);

    const rawExport = identifier(collection.slug, "collection");
    let exportName = rawExport;
    suffix = 2;
    while (usedExports.has(exportName)) {
      exportName = `${rawExport}_${suffix++}`;
    }
    usedExports.add(exportName);

    writeFileSync(join(dir, `${base}.ts`), collectionModule(exportName, collection), "utf8");
    entries.push({ base, exportName });
  }

  writeFileSync(join(dir, "locales.ts"), localesModule(schemas), "utf8");
  writeFileSync(join(dir, "index.ts"), indexModule(schemas, entries), "utf8");

  return { files: entries.length + 2, collections: entries.length };
}
