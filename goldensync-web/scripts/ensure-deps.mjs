#!/usr/bin/env node
// WHAT: Fail fast when Next.js is missing or incompletely installed before npm run dev/build.
// HOW: Checks node_modules/next package.json plus a CLI binary/shim; exits 1 with install hint.
// USAGE: node scripts/ensure-deps.mjs (also via predev / prebuild)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextPkg = path.join(root, "node_modules", "next");
const nextBinDir = path.join(root, "node_modules", ".bin");
const nextBin = path.join(nextBinDir, "next");
const nextCmd = path.join(nextBinDir, "next.cmd");
const nextPkgJson = path.join(nextPkg, "package.json");
const nextDistBin = path.join(nextPkg, "dist", "bin", "next");

const hasNextPkgJson = fs.existsSync(nextPkgJson);
const hasNextShim =
  fs.existsSync(nextCmd) || fs.existsSync(nextBin) || fs.existsSync(nextDistBin);

if (!fs.existsSync(nextPkg) || !hasNextPkgJson || !hasNextShim) {
  console.error(
    "Missing or incomplete dependencies: Next.js CLI is not installed correctly.\n" +
      "From goldensync-web, run: npm ci\n" +
      "(or npm install if the lockfile is out of date)",
  );
  process.exit(1);
}
