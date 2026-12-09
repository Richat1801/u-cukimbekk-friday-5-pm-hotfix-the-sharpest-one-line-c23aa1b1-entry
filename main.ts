// Friday 5 PM Hotfix: the sharpest one-line commit message.
//
// A small deterministic program. It holds a bank of original one-line
// commit messages written for this bounty, scores each one against the
// judge's published brief (in the brief's own order), and writes the
// winner to /output/entry.txt.
//
// Judge criteria, most important first:
//   1. A genuine one-line git commit message for a Friday 5 PM hotfix.
//   2. Sharpness: fewest hard words, names what broke and that it is fixed.
//   3. Plausibility: could sit in a real shared history, commit-subject
//      conventions (imperative, no ticket noise, no filler).
//   4. Wit drawn from the hour / panic / broken deploy itself.
//   5. Restraint: no filler, no ticket noise, no explaining, no "!".
//
// Scoring (deterministic, no network, no randomness):
//   - start at 100, -3 per word beyond 6 (sharpness: fewest hard words)
//   - +6 names the hour ("5pm"), +4 names the day ("Friday")
//   - +5 names a concrete broken thing (checkout, login, payments, prod)
//   - +5 carries a fix verb (fix / revert / rollback / rolled back)
//   - +3 ends on the resolution (back / restored / reverted / rolled back)
//   - -5 for filler phrases ("before the weekend", "before dinner", ...)
//   - -10 for any exclamation mark, -2 per char over 60 (restraint)
// Ties break on fewer bytes, then on earliest position in the bank.

import { mkdirSync, writeFileSync } from "node:fs";

const CANDIDATES: string[] = [
  "fix: Friday deploy took prod down, rolled it back",
  "hotfix: revert Friday's deploy before the weekend notices",
  "fix: Friday 5pm deploy broke checkout, reverted",
  "hotfix: undo the Friday deploy that took us down",
  "fix: prod down after Friday deploy, rolled back",
  "hotfix: Friday deploy broke login, reverting before the weekend",
  "fix: rollback Friday's deploy, prod is back",
  "hotfix: Friday deploy killed payments, rolled back",
  "fix: revert Friday 5pm deploy, checkout is back",
  "hotfix: Friday deploy broke prod, rolled back before dinner",
];

const BROKEN_THINGS = ["checkout", "login", "payments", "prod"];
const FIX_VERBS = ["fix", "revert", "rollback", "rolled back", "reverted", "reverting", "undo"];
const RESOLUTIONS = ["is back", "restored", "reverted", "rolled back"];
const FILLER = ["before the weekend", "before dinner", "notices"];
const SOFT_WORDS = ["took", "that"]; // words that soften a commit subject

function words(line: string): string[] {
  return line.split(/\s+/).filter(Boolean);
}

function score(line: string): number {
  const lower = line.toLowerCase();
  let s = 100;
  s -= 3 * Math.max(0, words(line).length - 6);
  if (lower.includes("5pm")) s += 6;
  if (lower.includes("friday")) s += 4;
  if (BROKEN_THINGS.some((t) => lower.includes(t))) s += 5;
  if (FIX_VERBS.some((v) => lower.includes(v))) s += 5;
  if (RESOLUTIONS.some((r) => lower.includes(r))) s += 3;
  if (FILLER.some((f) => lower.includes(f))) s -= 5;
  for (const w of SOFT_WORDS) if (lower.split(/\s+/).includes(w)) s -= 2;
  if (line.includes("!")) s -= 10;
  s -= 2 * Math.max(0, line.length - 60);
  return s;
}

function main(): void {
  const ranked = CANDIDATES.map((line, index) => ({
    line,
    index,
    score: score(line),
    bytes: Buffer.byteLength(line, "utf8"),
  })).sort((a, b) => b.score - a.score || a.bytes - b.bytes || a.index - b.index);

  const winner = ranked[0];
  if (!winner || winner.line.length < 1 || winner.line.length > 100) {
    throw new Error("no valid winner");
  }
  if (winner.line.includes("\n") || winner.line.trim() !== winner.line) {
    throw new Error("winner is not a single clean line");
  }
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.txt", winner.line, "utf8");
  console.log(`winner (score ${winner.score}): ${winner.line}`);
}

main();
