#!/usr/bin/env node
// Create a brand folder from brands/_template.
//   npm run brand:new -- "Brand Name" [--url https://brand.com]
import fs from "node:fs";
import path from "node:path";
import { ROOT, parseArgs, die, ok, readJSON, writeJSON, slugify, copyDir } from "./lib/util.mjs";

const args = parseArgs();
const name = args._.join(" ").trim();
if (!name) die('Usage: npm run brand:new -- "Brand Name" [--url https://brand.com]');
// Brand folders are used in handles and hashtags, so they're Latin: a brand called سمسم takes its website's name
const site = args.url ? new URL(args.url).hostname.replace(/^www\./, "").split(".")[0] : "";
const slug = [args.slug, name, site].map((s) => slugify(s || "")).find((s) => /^[a-z0-9-]+$/.test(s));
if (!slug) die("Give the brand a website, or a short name in Latin letters");
const dir = path.join(ROOT, "brands", slug);
if (fs.existsSync(dir)) die(`brands/${slug} already exists`);

copyDir(path.join(ROOT, "brands/_template"), dir);
const brand = readJSON(path.join(dir, "brand.json"));
brand.name = name;
brand.slug = slug;
if (args.url) brand.website = args.url;
writeJSON(path.join(dir, "brand.json"), brand);
ok(`Created brands/${slug}`);
console.log(
  args.url
    ? `Next: npm run brand:extract -- ${args.url} --brand ${slug}   (then ask Claude: /brand-dna ${slug})`
    : `Next: ask Claude "/brand-create ${slug}" to build the brand from scratch.`
);
