#!/usr/bin/env node
// Is a project ready to post? Lists what to fix first; exits with 1 while anything is left.
//   npm run ready -- <project>
import fs from "node:fs";
import path from "node:path";
import { parseArgs, die, ok, relPath } from "./lib/util.mjs";
import { checkFolder } from "./lib/publish.mjs";

const dir = path.resolve(parseArgs()._[0] || ".");
if (!fs.existsSync(path.join(dir, "project.json"))) die(`No project.json in ${dir}`);
const results = checkFolder(dir);
for (const r of results) console.log(`${r.level === "fix" ? "\x1b[31m✖\x1b[0m" : "\x1b[33m•\x1b[0m"} ${r.text}`);
const fixes = results.filter((r) => r.level === "fix").length;
if (fixes) die(`${fixes} to fix before posting ${relPath(dir)}`);
ok(`${relPath(dir)} is ready to post`);
