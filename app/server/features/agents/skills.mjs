// The skills (step-by-step workflows) and roles (specialists) in .claude/, which every agent here can use.
import fs from "node:fs";
import path from "node:path";
import { ROOT, readText } from "../../core/paths.mjs";

/** The `key: value` lines between the --- marks at the top of a Markdown file */
export function frontmatter(text) {
  const head = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || "";
  return Object.fromEntries([...head.matchAll(/^([\w-]+):[ \t]*(.*)$/gm)].map((m) => [m[1], m[2].trim().replace(/^(["'])(.*)\1$/, "$2")]));
}

const dir = (name) => path.join(ROOT, ".claude", name);
const names = (d) => (fs.existsSync(d) ? fs.readdirSync(d).sort() : []);
/** { name, about, when, hint }: descriptions here end with `Use for "…"`, which the UI shows as examples */
function describe(name, file) {
  const f = frontmatter(readText(file));
  const [about, when] = (f.description || "").split(/\s*(?=\bUse (?:for|when|before)\b)/);
  return { name: f.name || name, about: about.trim(), when: when?.trim() || "", hint: f["argument-hint"] || "" };
}
export function listSkills() {
  const skills = names(dir("skills")).filter((n) => fs.existsSync(path.join(dir("skills"), n, "SKILL.md")));
  const roles = names(dir("agents")).filter((n) => n.endsWith(".md"));
  return {
    skills: skills.map((n) => describe(n, path.join(dir("skills"), n, "SKILL.md"))),
    roles: roles.map((n) => describe(n.slice(0, -3), path.join(dir("agents"), n))),
  };
}
