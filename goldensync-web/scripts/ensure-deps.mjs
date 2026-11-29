#!/usr/bin/env node
// WHAT: Fail fast when node_modules/next is missing before npm run dev/build.
// HOW: Resolves package root and checks for node_modules/next; exits 1 with install hint.
// USAGE: node scripts/ensure-deps.mjs (also via predev / prebuild)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextPkg = path.join(root, "node_modules", "next");

if (!fs.existsSync(nextPkg)) {
  console.error(
    "Missing dependencies: node_modules/next not found.\n" +
      "From goldensync-web, run: npm ci\n" +
      "(or npm install if the lockfile is out of date)",
  );
  process.exit(1);
}
