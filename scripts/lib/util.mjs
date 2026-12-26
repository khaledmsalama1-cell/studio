import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Tiny argv parser: --key value, --flag, and positionals. */
export function parseArgs(argv = process.argv.slice(2)) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, inline] = a.slice(2).split("=", 2);
      if (inline !== undefined) args[k] = inline;
      else if (argv[i + 1] && !argv[i + 1].startsWith("--")) args[k] = argv[++i];
      else args[k] = true;
    } else args._.push(a);
  }
  return args;
}

/** A path for printing, JSON and commands: relative to the repo (or `base`), always with forward slashes. */
export const relPath = (abs, base = ROOT) => path.relative(base, abs).split(path.sep).join("/");

/** Python of the local voice environment made by `npm run setup:voice` */
export const venvPython = path.join(ROOT, ".venv-voice", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");

/**
 * [command, args] ready for spawn/execFile. On Windows npm-installed commands (npx, npm, codex, gemini…) are .cmd
 * wrappers Node can't start without a shell, and a shell would interpret scripts and prompts passed as arguments,
 * so this runs the program the wrapper points to.
 */
export function bin(cmd, args = []) {
  if (process.platform !== "win32" || path.extname(cmd)) return [cmd, args];
  for (const dir of (process.env.PATH || "").split(path.delimiter)) {
    if (fs.existsSync(path.join(dir, `${cmd}.exe`))) return [cmd, args];
    const wrapper = path.join(dir, `${cmd}.cmd`);
    if (!fs.existsSync(wrapper)) continue;
    // The last path in a wrapper is the program; earlier ones look for node.exe
    const target = [...fs.readFileSync(wrapper, "utf8").matchAll(/%~?dp0%?\\([^"%]+\.(?:[cm]?js|exe))"/gi)].at(-1)?.[1];
    if (target) return /\.exe$/i.test(target) ? [path.join(dir, target), args] : [process.execPath, [path.join(dir, target), ...args]];
  }
  return [cmd, args];
}

export function die(msg) {
  console.error(`\x1b[31m✖\x1b[0m ${msg}`);
  process.exit(1);
}

export function ok(msg) {
  console.log(`\x1b[32m✔\x1b[0m ${msg}`);
}

export function readJSON(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function writeJSON(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n");
}

/** Today's date here, not in UTC, as YYYY-MM-DD */
export const today = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

/** A folder name: lower case, without accents. Arabic and other letters stay, so a design keeps the name it was given */
export function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function copyDir(src, dest, { skip = [] } = {}) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (skip.includes(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d, { skip });
    else fs.copyFileSync(s, d);
  }
}

/** Load .env from the repo root into process.env (no dependency needed). */
export function loadEnv() {
  const p = path.join(ROOT, ".env");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

/** Write <project>/.remotion-props.json for the shared Remotion engine; missing media is dropped so renders don't fail. */
export function writeRemotionProps(dir) {
  const project = readJSON(path.join(dir, "project.json"));
  const content = readJSON(path.join(dir, "content.json"));
  const capsPath = path.join(dir, "captions.json");
  const captions = fs.existsSync(capsPath) ? readJSON(capsPath) : null;
  for (const key of ["voiceover", "music"])
    if (content[key]?.file && !fs.existsSync(path.join(dir, content[key].file))) content[key] = { ...content[key], file: "" };
  const props = path.join(dir, ".remotion-props.json");
  fs.writeFileSync(props, JSON.stringify({ project, content, captions }));
  return { props, content };
}
