/**
 * Schemas, database and uploaded-asset backup and restore.
 *
 * A backup is a single gzip-compressed JSON archive (`<name>.serenojs`) that
 * bundles:
 * - the collection descriptors from `src/schemas` (the source of truth),
 * - a consistent SQLite snapshot of `.data/admin.db` (via `VACUUM INTO`),
 * - every file under `public/images` (committed assets) and `public/files`
 *   (runtime uploads), stored as base64.
 *
 * The module also runs a lightweight scheduler that drops a fresh backup into
 * `.data/backups` on startup (when overdue) and then every N hours.
 *
 * Server-only: reads/writes the filesystem and talks to the DB layer.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

import { getDb } from "./db.server.js";
import {
  writeSchemaFiles,
  type BackupSchemas,
  type SchemaWriteResult,
} from "./schema-codegen.server.js";
import { configureCms, getCmsConfig } from "../runtime.js";
import { isMediaUrl } from "./media.js";
import type { CollectionDef, FieldDef, FieldType } from "./types.js";

export const BACKUP_FORMAT = "serenojs-backup";
export const BACKUP_VERSION = 2;
export const BACKUP_EXTENSION = ".serenojs";

export const BACKUP_DIR = resolve(process.cwd(), ".data/backups");
export const PUBLIC_DIR = resolve(process.cwd(), "public");

/** Directories (relative to `public/`) included in a backup. */
const ASSET_DIRS = ["images", "files"] as const;

const SQLITE_MAGIC = "SQLite format 3\u0000";

export class BackupError extends Error {
  status: number;
  constructor(message: string, status = 422) {
    super(message);
    this.status = status;
  }
}

export type BackupInfo = {
  name: string;
  size: number;
  createdAt: string;
  /** Number of bundled assets, or `null` when unknown (list view). */
  assets: number | null;
};

export type BackupManifest = {
  format: string;
  version: number;
  createdAt: string;
  databaseBytes: number;
  assets: number;
  /** Number of schema modules written during restore. */
  schemas: number;
};

type BackupAsset = { path: string; data: string };

type BackupPayload = {
  format: string;
  version: number;
  createdAt: string;
  database: string;
  assets: BackupAsset[];
  /** Collection descriptors. Absent on archives created by older versions. */
  schemas?: BackupSchemas;
};

const NAME_RE = /^[a-zA-Z0-9._-]+\.serenojs$/;

function nowStamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
}

/** Recursively collect files under `dir`, keyed by their path relative to `base`. */
function collectFiles(dir: string, base: string, out: Map<string, string>): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, base, out);
    } else if (entry.isFile()) {
      const rel = relative(base, full).split(sep).join("/");
      out.set(rel, full);
    }
  }
}

/** Consistent snapshot of the live database file. */
function snapshotDatabase(): Buffer {
  const db = getDb();
  const tmp = join(
    tmpdir(),
    `serenojs-${Date.now()}-${Math.random().toString(16).slice(2)}.db`,
  );
  try {
    // `VACUUM INTO` writes a transactionally consistent copy, WAL included.
    db.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
    return readFileSync(tmp);
  } finally {
    rmSync(tmp, { force: true });
  }
}

/** Build the raw (uncompressed) `.serenojs` payload. */
function buildPayload(): BackupPayload {
  const database = snapshotDatabase();

  const files = new Map<string, string>();
  for (const dir of ASSET_DIRS) {
    collectFiles(join(PUBLIC_DIR, dir), PUBLIC_DIR, files);
  }

  const assets: BackupAsset[] = [];
  for (const [path, full] of files) {
    assets.push({ path, data: readFileSync(full).toString("base64") });
  }
  assets.sort((a, b) => a.path.localeCompare(b.path));

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    database: database.toString("base64"),
    assets,
    schemas: currentSchemas(),
  };
}

/** Create an in-memory backup archive (gzip). */
export function createBackupBuffer(): Buffer {
  return gzipSync(Buffer.from(JSON.stringify(buildPayload()), "utf8"));
}

/** Create a backup and persist it under `.data/backups`. Returns its metadata. */
export function createBackup(): BackupInfo {
  ensureDir(BACKUP_DIR);
  const name = `backup-${nowStamp()}-${Math.random().toString(16).slice(2, 8)}${BACKUP_EXTENSION}`;
  const buffer = createBackupBuffer();
  const path = join(BACKUP_DIR, name);
  writeFileSync(path, buffer);

  const info = inspectBackup(buffer);
  return { name, size: buffer.length, ...info };}

function inspectBackup(buffer: Buffer): { createdAt: string; assets: number } {
  const payload = parsePayload(buffer);
  return { createdAt: payload.createdAt, assets: payload.assets.length };
}

function parsePayload(buffer: Buffer): BackupPayload {
  const maxOutputLength = Math.max(
    20 * 1024 * 1024,
    getCmsConfig().bodyLimit.maxSize * 10,
  );
  let json: unknown;
  try {
    json = JSON.parse(
      gunzipSync(buffer, { maxOutputLength }).toString("utf8"),
    );
  } catch {
    throw new BackupError("Arquivo de backup inválido ou corrompido.");
  }

  const payload = json as Partial<BackupPayload>;
  if (
    payload?.format !== BACKUP_FORMAT ||
    typeof payload.database !== "string" ||
    !Array.isArray(payload.assets)
  ) {
    throw new BackupError("Formato de backup não reconhecido.");
  }
  return payload as BackupPayload;
}

/** List stored backups, newest first. */
export function listBackups(): BackupInfo[] {
  if (!existsSync(BACKUP_DIR)) return [];
  return readdirSync(BACKUP_DIR)
    .filter((name) => NAME_RE.test(name))
    .map((name) => {
      const full = join(BACKUP_DIR, name);
      const stat = statSync(full);
      return {
        name,
        size: stat.size,
        createdAt: stat.mtime.toISOString(),
        assets: null,
      } satisfies BackupInfo;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function safeBackupPath(name: string): string {
  if (!NAME_RE.test(name)) {
    throw new BackupError("Nome de backup inválido.", 400);
  }
  const full = join(BACKUP_DIR, name);
  if (!full.startsWith(BACKUP_DIR)) {
    throw new BackupError("Nome de backup inválido.", 400);
  }
  if (!existsSync(full)) {
    throw new BackupError("Backup não encontrado.", 404);
  }
  return full;
}

/** Read a stored backup into memory. */
export function readBackup(name: string): { info: BackupInfo; buffer: Buffer } {
  const full = safeBackupPath(name);
  const buffer = readFileSync(full);
  const stat = statSync(full);
  return {
    info: {
      name,
      size: stat.size,
      createdAt: stat.mtime.toISOString(),
      assets: null,
    },
    buffer,
  };
}

/** Delete a stored backup. Returns true when a file was removed. */
export function deleteBackup(name: string): boolean {
  const full = safeBackupPath(name);
  rmSync(full, { force: true });
  return true;
}

/** Keep only the `keep` most recent backups. */
export function pruneBackups(keep: number): number {
  const limit = Math.max(1, Math.floor(keep));
  const list = listBackups();
  let removed = 0;
  for (const backup of list.slice(limit)) {
    rmSync(join(BACKUP_DIR, backup.name), { force: true });
    removed += 1;
  }
  return removed;
}

function writeAsset(path: string, data: Buffer): void {
  const normalized = path.replace(/\\/g, "/");
  if (
    normalized.includes("..") ||
    !ASSET_DIRS.some((dir) => normalized.startsWith(`${dir}/`))
  ) {
    throw new BackupError(`Caminho de arquivo inválido no backup: ${path}`);
  }
  const target = resolve(PUBLIC_DIR, normalized);
  if (!target.startsWith(PUBLIC_DIR + sep)) {
    throw new BackupError(`Caminho de arquivo inválido no backup: ${path}`);
  }
  ensureDir(resolve(target, ".."));
  writeFileSync(target, data);
}

/** Table names present in `main` (excluding SQLite internals). */
function mainTables(db: ReturnType<typeof getDb>): string[] {
  return (
    db
      .prepare(
        `SELECT name FROM main.sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`,
      )
      .all() as { name: string }[]
  ).map((row) => row.name);
}

function tableColumns(
  db: ReturnType<typeof getDb>,
  schema: "main" | "restore",
  table: string,
): string[] {
  return (
    db.prepare(`PRAGMA ${schema}.table_info(${quoteIdent(table)})`).all() as {
      name: string;
    }[]
  ).map((row) => row.name);
}

function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

/** Tables declared in an attached schema (excluding SQLite internals). */
function attachedTables(
  db: ReturnType<typeof getDb>,
  schema: "main" | "restore",
): { name: string; sql: string | null }[] {
  return db
    .prepare(
      `SELECT name, sql FROM ${schema}.sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`,
    )
    .all() as { name: string; sql: string | null }[];
}

/** Recreate a table that does not exist in the live database yet. */
function createMissingTable(
  db: ReturnType<typeof getDb>,
  table: { name: string; sql: string | null },
): void {
  if (!table.sql) return;
  db.exec(table.sql);
}

/**
 * Add columns that exist in the backup but not in the live table. Without this,
 * data stored in newer columns would be silently dropped on restore.
 */
function addMissingColumns(
  db: ReturnType<typeof getDb>,
  table: string,
  target: Set<string>,
): void {
  const source = db
    .prepare(`PRAGMA restore.table_info(${quoteIdent(table)})`)
    .all() as {
    name: string;
    type: string;
    notnull: number;
    dflt_value: string | null;
  }[];

  for (const column of source) {
    if (target.has(column.name)) continue;
    let definition = `${quoteIdent(column.name)} ${column.type || "TEXT"}`;
    if (column.dflt_value !== null) {
      definition += ` NOT NULL DEFAULT ${column.dflt_value}`;
    }
    // SQLite cannot add a NOT NULL column without a default; keep it nullable.
    db.exec(`ALTER TABLE main.${quoteIdent(table)} ADD COLUMN ${definition}`);
    target.add(column.name);
  }
}

/** Recreate indexes/triggers from the backup whose names are absent live. */
function createMissingSchemaObjects(db: ReturnType<typeof getDb>): void {
  const existing = new Set(
    (
      db
        .prepare(
          `SELECT name FROM main.sqlite_master WHERE type IN ('index', 'trigger')`,
        )
        .all() as { name: string }[]
    ).map((row) => row.name),
  );
  const objects = db
    .prepare(
      `SELECT name, sql FROM restore.sqlite_master WHERE type IN ('index', 'trigger') AND sql IS NOT NULL`,
    )
    .all() as { name: string; sql: string }[];

  for (const object of objects) {
    if (existing.has(object.name)) continue;
    db.exec(object.sql);
    existing.add(object.name);
  }
}

/** Current descriptors, persisted inside every new backup. */
function currentSchemas(): BackupSchemas {
  const config = getCmsConfig();
  return {
    title: config.title,
    defaultLocale: config.defaultLocale,
    locales: config.locales,
    collections: config.collections,
  };
}

/** Validate the schema section of an uploaded archive. */
function normalizeSchemas(
  value: unknown,
  fallback: BackupSchemas,
): BackupSchemas | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<BackupSchemas>;
  if (!Array.isArray(record.collections)) return null;

  const locales = Array.isArray(record.locales)
    ? record.locales.filter(
        (locale): locale is { code: string; label: string } =>
          Boolean(locale) &&
          typeof locale === "object" &&
          typeof (locale as { code?: unknown }).code === "string" &&
          typeof (locale as { label?: unknown }).label === "string",
      )
    : fallback.locales;
  const collections = record.collections.filter(
    (collection): collection is CollectionDef =>
      Boolean(collection) &&
      typeof collection === "object" &&
      typeof (collection as { slug?: unknown }).slug === "string" &&
      typeof (collection as { label?: unknown }).label === "string" &&
      Array.isArray((collection as { fields?: unknown }).fields),
  );
  // A malformed archive must not overwrite the host schemas with a partial set.
  if (collections.length !== record.collections.length) return null;

  return {
    title: typeof record.title === "string" && record.title ? record.title : fallback.title,
    locales: locales.length > 0 ? locales : fallback.locales,
    defaultLocale:
      typeof record.defaultLocale === "string" && record.defaultLocale
        ? record.defaultLocale
        : fallback.defaultLocale,
    collections,
  };
}

function humanize(name: string): string {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return name;
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function inferFieldType(sqlType: string, samples: unknown[]): FieldType {
  const type = (sqlType || "").toUpperCase();
  if (type.includes("INT")) {
    const numbers = samples.map((value) => Number(value));
    if (
      numbers.length > 0 &&
      numbers.every((value) => value === 0 || value === 1)
    ) {
      return "boolean";
    }
    return "number";
  }
  if (
    type.includes("REAL") ||
    type.includes("NUM") ||
    type.includes("DEC") ||
    type.includes("FLOA") ||
    type.includes("DOUB")
  ) {
    return "number";
  }

  for (const value of samples) {
    if (typeof value !== "string") continue;
    const text = value.trim();
    if (!text) continue;
    if (
      (text.startsWith("/files/") || text.startsWith("/images/")) &&
      /\.(png|jpe?g|gif|webp|avif|svg|pdf)(\?|$)/i.test(text)
    ) {
      return "media";
    }
    if (text.startsWith("[") && text.endsWith("]")) {
      try {
        const parsed: unknown = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (
            parsed.every(
              (entry) =>
                Boolean(entry) &&
                typeof entry === "object" &&
                !Array.isArray(entry) &&
                typeof (entry as { url?: unknown }).url === "string" &&
                isMediaUrl((entry as { url: string }).url) &&
                Object.keys(entry as Record<string, unknown>).every((key) =>
                  ["url", "alt", "primary"].includes(key),
                ),
            )
          ) {
            return "media-list";
          }
          if (
            parsed.every(
              (entry) =>
                Boolean(entry) &&
                typeof entry === "object" &&
                !Array.isArray(entry),
            )
          ) {
            return "object-list";
          }
          if (parsed.every((entry) => typeof entry === "string")) {
            return "list";
          }
        }
      } catch {
        // Not JSON; keep it as text.
      }
    }
  }
  return "text";
}

/** Approximate type of a value found inside an inferred `object-list`. */
function inferScalarType(samples: unknown[]): FieldType {
  if (samples.length > 0 && samples.every((value) => typeof value === "boolean")) {
    return "boolean";
  }
  if (samples.length > 0 && samples.every((value) => typeof value === "number")) {
    return "number";
  }
  if (
    samples.length > 0 &&
    samples.every(
      (value) =>
        Array.isArray(value) &&
        value.every((entry) => typeof entry === "string"),
    )
  ) {
    return "list";
  }
  return "text";
}

/** Reconstruct the subfields of an inferred `object-list` from raw samples. */
function inferObjectFields(samples: unknown[]): FieldDef[] {
  const values = new Map<string, unknown[]>();
  for (const sample of samples) {
    if (typeof sample !== "string") continue;
    try {
      const parsed: unknown = JSON.parse(sample);
      if (!Array.isArray(parsed)) continue;
      for (const entry of parsed) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
        for (const [key, value] of Object.entries(
          entry as Record<string, unknown>,
        )) {
          const list = values.get(key) ?? [];
          if (value !== null && value !== undefined) list.push(value);
          values.set(key, list);
        }
      }
    } catch {
      // Not JSON; ignore this sample.
    }
  }
  return [...values.entries()].map(([name, entries]) => ({
    name,
    label: humanize(name),
    type: inferScalarType(entries),
    localized: false,
  }));
}

/**
 * Reconstruct descriptors from the backup database for archives created before
 * schemas were embedded. Types are inferred from SQLite columns and samples.
 */
function inferSchemas(
  db: ReturnType<typeof getDb>,
  schema: "restore",
  fallback: BackupSchemas,
): BackupSchemas {
  const localeCodes = [...fallback.locales.map((locale) => locale.code)].sort(
    (a, b) => b.length - a.length,
  );
  const collections: CollectionDef[] = [];

  for (const table of attachedTables(db, schema)) {
    if (!table.name.startsWith("c_")) continue;
    const slug = table.name.slice(2);
    const columns = db
      .prepare(`PRAGMA ${schema}.table_info(${quoteIdent(table.name)})`)
      .all() as { name: string; type: string }[];
    const rows = db
      .prepare(`SELECT * FROM ${schema}.${quoteIdent(table.name)} LIMIT 100`)
      .all() as Record<string, unknown>[];

    type Group = {
      base: string;
      localized: boolean;
      locales: Set<string>;
      sqlType: string;
      samples: unknown[];
    };
    const groups = new Map<string, Group>();

    for (const column of columns) {
      if (column.name === "id" || column.name === "created_at" || column.name === "updated_at") {
        continue;
      }
      let base = column.name;
      let localized = false;
      let locale: string | null = null;
      for (const code of localeCodes) {
        if (column.name.endsWith(`_${code}`)) {
          base = column.name.slice(0, -code.length - 1);
          localized = true;
          locale = code;
          break;
        }
      }

      let group = groups.get(base);
      if (!group) {
        group = { base, localized: false, locales: new Set(), sqlType: column.type, samples: [] };
        groups.set(base, group);
      }
      if (localized && locale) {
        group.localized = true;
        group.locales.add(locale);
      }
      if (!group.sqlType) group.sqlType = column.type;
      for (const row of rows) {
        const value = row[column.name];
        if (value !== null && value !== undefined) group.samples.push(value);
      }
    }

    const fields: FieldDef[] = [];
    const usedLocales = new Set<string>();
    for (const group of groups.values()) {
      const type = inferFieldType(group.sqlType, group.samples.slice(0, 50));
      const field: FieldDef = {
        name: group.base,
        label: humanize(group.base),
        type,
        localized: group.localized,
      };
      if (type === "object-list") {
        const inferred = inferObjectFields(group.samples.slice(0, 50));
        if (inferred.length > 0) {
          field.fields = inferred;
        } else {
          field.type = "text";
        }
      }
      fields.push(field);
      for (const code of group.locales) usedLocales.add(code);
    }

    const collection: CollectionDef = {
      slug,
      label: humanize(slug),
      fields,
    };
    if (usedLocales.size > 0) {
      collection.locales = fallback.locales
        .map((locale) => locale.code)
        .filter((code) => usedLocales.has(code));
    }
    collections.push(collection);
  }

  return {
    title: fallback.title,
    defaultLocale: fallback.defaultLocale,
    locales: fallback.locales,
    collections,
  };
}

function schemaDirectory(): string {
  return resolve(process.cwd(), getCmsConfig().schemas.path);
}

/** Make the restored descriptors active immediately, not only after reboot. */
function applySchemas(schemas: BackupSchemas): void {
  const current = getCmsConfig();
  configureCms({
    ...current,
    title: schemas.title,
    collections: schemas.collections,
    locales: schemas.locales,
    defaultLocale: schemas.defaultLocale,
  });
}

/**
 * Restore a backup archive.
 *
 * Instead of replacing the SQLite file on disk (which conflicts with the live
 * connection and any duplicated module instances), the uploaded database is
 * attached and its tables are copied into the running database inside a single
 * transaction. The schema modules are rewritten to `schemas.path` and bundled
 * assets to `public/`.
 */
export function restoreBackup(buffer: Buffer): BackupManifest {
  const payload = parsePayload(buffer);

  let database: Buffer;
  try {
    database = Buffer.from(payload.database, "base64");
  } catch {
    throw new BackupError("Banco de dados do backup é inválido.");
  }
  if (
    database.length < SQLITE_MAGIC.length ||
    database.subarray(0, SQLITE_MAGIC.length).toString("latin1") !== SQLITE_MAGIC
  ) {
    throw new BackupError("Banco de dados do backup é inválido.");
  }

  const db = getDb();
  const fallback = currentSchemas();
  let schemas = normalizeSchemas(payload.schemas, fallback);
  const tmp = join(
    tmpdir(),
    `serenojs-restore-${Date.now()}-${Math.random().toString(16).slice(2)}.db`,
  );
  writeFileSync(tmp, database);

  try {
    db.exec(`ATTACH DATABASE '${tmp.replace(/'/g, "''")}' AS restore`);
  } catch (error) {
    rmSync(tmp, { force: true });
    throw new BackupError(
      `Não foi possível ler o banco do backup: ${(error as Error).message}`,
    );
  }

  try {
    const restoredTables = attachedTables(db, "restore");
    const restored = new Set(restoredTables.map((table) => table.name));
    const existing = new Set(mainTables(db));
    schemas ??= inferSchemas(db, "restore", fallback);

    db.exec("BEGIN");
    try {
      // Wipe tables that are not part of the backup.
      for (const table of existing) {
        if (!restored.has(table)) {
          db.exec(`DELETE FROM main.${quoteIdent(table)}`);
        }
      }
      // Recreate missing tables so the backup schema itself is restored.
      for (const table of restoredTables) {
        if (existing.has(table.name)) continue;
        createMissingTable(db, table);
        existing.add(table.name);
      }
      // Copy every shared table, column by column.
      for (const table of restored) {
        const target = new Set(tableColumns(db, "main", table));
        addMissingColumns(db, table, target);
        const source = new Set(tableColumns(db, "restore", table));
        const columns = [...target].filter((column) => source.has(column));
        if (columns.length === 0) continue;
        const list = columns.map(quoteIdent).join(", ");
        db.exec(`DELETE FROM main.${quoteIdent(table)}`);
        db.exec(
          `INSERT INTO main.${quoteIdent(table)} (${list}) SELECT ${list} FROM restore.${quoteIdent(table)}`,
        );
      }
      // Restore indexes/triggers declared by the backup.
      createMissingSchemaObjects(db);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  } finally {
    db.exec("DETACH DATABASE restore");
    rmSync(tmp, { force: true });
  }

  for (const asset of payload.assets) {
    if (!asset || typeof asset.path !== "string" || typeof asset.data !== "string") {
      continue;
    }
    writeAsset(asset.path, Buffer.from(asset.data, "base64"));
  }

  const restoredSchemas = schemas ?? fallback;
  let written: SchemaWriteResult;
  try {
    written = writeSchemaFiles(schemaDirectory(), restoredSchemas);
  } catch (error) {
    throw new BackupError(
      `Banco e arquivos restaurados, mas não foi possível gravar os schemas: ${(error as Error).message}`,
      500,
    );
  }
  applySchemas(restoredSchemas);

  return {
    format: payload.format,
    version: payload.version,
    createdAt: payload.createdAt,
    databaseBytes: database.length,
    assets: payload.assets.length,
    schemas: written.files,
  };
}

/* -------------------------------------------------------------------------- */
/* Scheduled routine                                                          */
/* -------------------------------------------------------------------------- */

function backupDisabled(): boolean {
  return (
    process.env.ADMIN_BACKUP === "false" || !getCmsConfig().backup.enabled
  );
}

function intervalHours(): number {
  return Number(
    process.env.ADMIN_BACKUP_INTERVAL_HOURS ??
      getCmsConfig().backup.intervalHours,
  );
}

function keepCount(): number {
  return Number(process.env.ADMIN_BACKUP_KEEP ?? getCmsConfig().backup.keep);
}

const globalScope = globalThis as typeof globalThis & {
  [key: symbol]: boolean | undefined;
};
const SCHEDULER_KEY = Symbol.for("serenojs.backup-scheduler");

function intervalMs(): number {
  const configured = intervalHours();
  const hours = Number.isFinite(configured) && configured > 0 ? configured : 24;
  return hours * 60 * 60 * 1000;
}

function isDue(): boolean {
  const [latest] = listBackups();
  if (!latest) return true;
  const age = Date.now() - new Date(latest.createdAt).getTime();
  return age >= intervalMs();
}

function runBackup(): void {
  try {
    createBackup();
    const keep = keepCount();
    pruneBackups(Number.isFinite(keep) && keep > 0 ? keep : 10);
  } catch (error) {
    console.error("[backup] falha ao criar backup automático:", error);
  }
}

/**
 * Start the periodic backup routine. Idempotent: safe to call on every request
 * or module load, only the first call schedules anything.
 */
export function startBackupScheduler(): void {
  if (backupDisabled()) return;
  if (globalScope[SCHEDULER_KEY]) return;
  globalScope[SCHEDULER_KEY] = true;

  // Defer the first run so it never blocks the request that triggers startup.
  setTimeout(() => {
    if (isDue()) runBackup();
    const timer = setInterval(runBackup, intervalMs());
    timer.unref?.();
  }, 2_000).unref?.();
}
