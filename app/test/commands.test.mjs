// Unit tests for how scripts and the server start other programs and write paths (scripts/lib/util.mjs). Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT, bin, relPath } from "../../scripts/lib/util.mjs";

test("commands: npx starts on this system", () => {
  assert.match(execFileSync(...bin("npx", ["--version"])).toString(), /^\d+\.\d+/);
});
test("commands: a program with its own path or no wrapper is left alone", () => {
  assert.deepEqual(bin(process.execPath, ["a"]), [process.execPath, ["a"]]);
  assert.deepEqual(bin("no-such-command", ["a"]), ["no-such-command", ["a"]]);
});
test("commands: a Windows .cmd wrapper gets its arguments untouched", { skip: process.platform !== "win32" }, (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "studio bin "));
  const PATH = process.env.PATH;
  t.after(() => ((process.env.PATH = PATH), fs.rmSync(dir, { recursive: true, force: true })));
  fs.writeFileSync(path.join(dir, "echoer.js"), "process.stdout.write(JSON.stringify(process.argv.slice(2)))");
  fs.writeFileSync(path.join(dir, "echoer.cmd"), String.raw`IF EXIST "%dp0%\node.exe" ( SET "_prog=%dp0%\node.exe" )
"%_prog%"  "%dp0%\echoer.js" %*`);
  process.env.PATH = `${dir}${path.delimiter}${PATH}`;
  const args = ['say "hi" & calc | %PATH%', "two\nlines", "50% off ^!"];
  assert.deepEqual(JSON.parse(execFileSync(...bin("echoer", args)).toString()), args);
});
test("paths: always forward slashes", () => {
  assert.equal(relPath(path.join(ROOT, "projects", "a", "b")), "projects/a/b");
  assert.equal(relPath(path.join(ROOT, "projects", "a", "assets", "x.mp3"), path.join(ROOT, "projects", "a")), "assets/x.mp3");
});
