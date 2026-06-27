#!/usr/bin/env node
/**
 * branchbroom — sweep up local git branches. Classifies each as merged / gone /
 * stale / active and deletes the safe ones (merged) on confirmation. Never
 * touches the current branch, a protected branch, or an unmerged branch unless
 * you pass --force.
 */
import { execFileSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { stdin, stdout, argv, exit } from "node:process";

const C = { r: "\x1b[0m", d: "\x1b[2m", b: "\x1b[1m", grn: "\x1b[38;5;42m", red: "\x1b[38;5;203m", yel: "\x1b[38;5;221m", cy: "\x1b[36m", gr: "\x1b[90m" };
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const tryGit = (...a) => { try { return git(...a); } catch { return ""; } };

function arg(name, def) { const i = argv.indexOf(name); return i >= 0 ? (argv[i + 1] ?? def) : def; }
const has = (...f) => f.some((x) => argv.includes(x));

function main() {
  if (has("-h", "--help")) return help();
  if (!tryGit("rev-parse", "--is-inside-work-tree")) { console.error(`${C.red}not a git repository${C.r}`); exit(1); }

  const dry = has("-n", "--dry-run");
  const yes = has("-y", "--yes");
  const force = has("--force");
  const staleMonths = Number(arg("--stale", 3)) || 3;
  const protect = new Set(["main", "master", "develop", "release", ...String(arg("--protect", "")).split(",").filter(Boolean)]);

  const current = tryGit("branch", "--show-current");
  let def = "main";
  const head = tryGit("symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD");
  if (head) def = head.replace(/^origin\//, "");
  else for (const c of ["main", "master"]) if (tryGit("show-ref", "--verify", "--quiet", `refs/heads/${c}`) !== undefined && tryGit("rev-parse", "--verify", "--quiet", c)) { def = c; break; }

  const merged = new Set(tryGit("branch", "--merged", def).split("\n").map((s) => s.replace(/^[*+]/, "").trim()).filter(Boolean));
  const now = Date.now();
  const rows = tryGit("for-each-ref", "--format=%(refname:short)\t%(committerdate:unix)\t%(upstream:track)", "refs/heads")
    .split("\n").filter(Boolean).map((l) => {
      const [name, ts, track = ""] = l.split("\t");
      const months = (now - Number(ts) * 1000) / (30 * 864e5);
      let kind = "active";
      if (name === current) kind = "current";
      else if (protect.has(name)) kind = "protected";
      else if (/gone/.test(track)) kind = "gone";
      else if (merged.has(name) && name !== def) kind = "merged";
      else if (months >= staleMonths) kind = "stale";
      return { name, months, kind };
    });

  const tag = { current: `${C.gr}✓ keep    ${C.r}`, protected: `${C.gr}✓ keep    ${C.r}`, merged: `${C.grn}🧹 merged ${C.r}`, gone: `${C.yel}⚠ gone   ${C.r}`, stale: `${C.yel}⚠ stale  ${C.r}`, active: `${C.gr}· active  ${C.r}` };
  const ageStr = (m) => (m < 1 ? `${Math.round(m * 30)}d` : m < 12 ? `${Math.round(m)}mo` : `${(m / 12).toFixed(1)}y`);

  console.log(`\n${C.b}branchbroom${C.r} ${C.d}— ${rows.length} local branch(es), default ${def}${C.r}\n`);
  for (const x of rows) {
    const note = x.kind === "current" ? "(current)" : x.kind === "protected" ? "(protected)" : x.kind === "merged" ? `merged into ${def}, ${ageStr(x.months)} old` : x.kind === "gone" ? "upstream gone" : x.kind === "stale" ? `no commits in ${ageStr(x.months)}, not merged` : `${ageStr(x.months)} old`;
    console.log(`  ${tag[x.kind]} ${x.name.padEnd(22)} ${C.gr}${note}${C.r}`);
  }

  const safe = rows.filter((x) => x.kind === "merged");
  const risky = rows.filter((x) => x.kind === "gone" || x.kind === "stale");
  const targets = force ? [...safe, ...risky] : safe;

  console.log();
  if (!targets.length) { console.log(`${C.grn}nothing to sweep${C.r} ${C.d}— ${risky.length ? `${risky.length} gone/stale left (use --force to include)` : "all clean"}${C.r}\n`); return; }
  console.log(`${C.b}${targets.length} branch(es) to delete${C.r}${force ? ` ${C.d}(incl. gone/stale via --force)${C.r}` : ` ${C.d}(${risky.length} gone/stale skipped — use --force)${C.r}`}: ${targets.map((t) => t.name).join(", ")}`);
  if (dry) { console.log(`${C.d}--dry-run: nothing deleted.${C.r}\n`); return; }

  const run = () => {
    let ok = 0;
    for (const t of targets) {
      try { git("branch", force ? "-D" : "-d", t.name); console.log(`  ${C.grn}deleted${C.r} ${t.name}`); ok++; }
      catch { console.log(`  ${C.red}skipped${C.r} ${t.name} ${C.d}(unmerged — pass --force to force)${C.r}`); }
    }
    console.log(`\n${C.b}swept ${ok}/${targets.length}${C.r}\n`);
  };

  if (yes) return run();
  const rl = createInterface({ input: stdin, output: stdout });
  rl.question(`delete these ${targets.length}? [y/N] `).then((a) => { rl.close(); if (/^y/i.test(a.trim())) run(); else console.log(`${C.d}cancelled.${C.r}\n`); });
}

function help() {
  console.log(`branchbroom — sweep up local git branches

  branchbroom [options]

  (default)        list branches + delete the merged ones after a y/N prompt
  -n, --dry-run    show what would be deleted, delete nothing
  -y, --yes        skip the prompt
      --force      also delete gone + stale branches (uses -D)
      --stale <m>  months with no commits before a branch is "stale" (default 3)
      --protect a,b extra branch names to never touch
  -h, --help       this

Safe by default: never deletes the current branch, main/master/develop, or an
unmerged branch unless you pass --force.`);
}

main();
