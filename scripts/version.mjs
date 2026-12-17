#!/usr/bin/env node
/**
 * Bump @eutobias/serenojs and create-start-serenojs together and update the
 * starter's workspace dependency. Does not require a clean git tree and never
 * commits or tags.
 *
 * Usage: node scripts/version.mjs [patch|minor|major|x.y.z] [--dry-run]
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LIB_PKG = "packages/serenojs/package.json";
const CREATE_PKG = "packages/create-start-serenojs/package.json";
const STARTER_PKG = "packages/create-start-serenojs/templates/starter/package.json";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const target = args.find((arg) => !arg.startsWith("--")) ?? "patch";

function fail(message) {
  console.error(`version: ${message}`);
  process.exit(1);
}

function readJson(relativePath) {
  return JSON.parse(readFileSync(resolve(root, relativePath), "utf8"));
}

function writeJson(relativePath, data) {
  writeFileSync(
    resolve(root, relativePath),
    `${JSON.stringify(data, null, 2)}\n`,
    "utf8",
  );
}

function bump(current, kind) {
  if (/^\d+\.\d+\.\d+$/.test(kind)) return kind;
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(current);
  if (!match) fail(`current version "${current}" is not plain semver`);
  let [, major, minor, patch] = match;
  major = Number(major);
  minor = Number(minor);
  patch = Number(patch);
  if (kind === "patch") patch += 1;
  else if (kind === "minor") {
    minor += 1;
    patch = 0;
  } else if (kind === "major") {
    major += 1;
    minor = 0;
    patch = 0;
  } else {
    fail(`unknown bump "${kind}" (use patch, minor, major or x.y.z)`);
  }
  return `${major}.${minor}.${patch}`;
}

const libPkg = readJson(LIB_PKG);
const createPkg = readJson(CREATE_PKG);
const starterPkg = readJson(STARTER_PKG);

const currentLib = libPkg.version;
const currentCreate = createPkg.version;
const next = bump(currentLib, target);

const starterSpec = starterPkg.dependencies?.["@eutobias/serenojs"];
if (typeof starterSpec !== "string" || !starterSpec.startsWith("workspace:")) {
  fail(`starter dependency must start with workspace: (found ${String(starterSpec)})`);
}
const operator = /^workspace:([~^]?)/.exec(starterSpec)?.[1] ?? "";
const nextSpec = `workspace:${operator}${next}`;

libPkg.version = next;
createPkg.version = next;
starterPkg.dependencies["@eutobias/serenojs"] = nextSpec;

console.log(`@eutobias/serenojs: ${currentLib} -> ${next}`);
console.log(`create-start-serenojs: ${currentCreate} -> ${next}`);
console.log(`starter @eutobias/serenojs: ${starterSpec} -> ${nextSpec}`);

if (dryRun) {
  console.log("dry run; no files written.");
  process.exit(0);
}

writeJson(LIB_PKG, libPkg);
writeJson(CREATE_PKG, createPkg);
writeJson(STARTER_PKG, starterPkg);

// Keep pnpm-lock.yaml's importer specifier in sync with the starter manifest.
const install = spawnSync(
  "pnpm",
  ["install", "--lockfile-only", "--ignore-scripts"],
  { cwd: root, stdio: "inherit" },
);
if (install.status !== 0) {
  fail("packages were bumped, but updating pnpm-lock.yaml failed");
}
