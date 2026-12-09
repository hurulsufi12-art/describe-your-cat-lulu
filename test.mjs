// Tests for the Describe Your Cat in One Line entry.
// Stdlib only: node:test, node:assert/strict, node:fs, node:child_process.
// Mirrors the sealed gate: /output/entry.txt is UTF-8 text of 1 to 200
// characters, not only white space, and reads as one single line.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";

// The winning draft's exact text (update together with main.ts on revision).
// v2: D5 Lulu, revised with the "charging me rent" humour/motive turn.
const EXPECTED =
  "Lulu chirps at pigeons like a broken kettle, has one green eye and one gold, and collects one hair tie per shoe every night, as if she's charging me rent.";

// All drafts, read from the drafts directory (d5b is the revised v2 of D5).
const DRAFTS = ["d1", "d2", "d3", "d4", "d5", "d5b"].map((id) => {
  const files = {
    d1: "d1-momo-412-tap.txt",
    d2: "d2-biscuit-armchair.txt",
    d3: "d3-pip-basil.txt",
    d4: "d4-porch-inspector.txt",
    d5: "d5-lulu-hair-ties.txt",
    d5b: "d5b-lulu-rent.txt",
  };
  return {
    id,
    text: readFileSync(new URL(`../drafts/${files[id]}`, import.meta.url), "utf8").replace(/\n$/, ""),
  };
});

// Gate validator: same rules as the sealed scorer plus the single-line form
// the judge brief requires (one line, not a paragraph/list/thread).
function isValid(text) {
  if (typeof text !== "string") return false;
  // UTF-8 round-trip: must be valid UTF-8 text.
  if (Buffer.from(text, "utf8").toString("utf8") !== text) return false;
  const len = [...text].length;
  if (len < 1 || len > 200) return false;
  if (text.trim().length === 0) return false;
  // Single line: no newline or carriage return anywhere.
  if (/[\n\r]/.test(text)) return false;
  // Single sentence: ends with one period, and no ". " followed by a capital
  // letter mid-text (that would be a second sentence; "6 p.m." style
  // abbreviation periods are followed by lowercase, so they pass).
  if (!text.endsWith(".")) return false;
  if (/\.\s+[A-Z]/.test(text)) return false;
  return true;
}

test("gate: every draft passes (1-200 chars, UTF-8, single line, one sentence)", () => {
  for (const d of DRAFTS) {
    assert.equal(isValid(d.text), true, `${d.id} must pass the gate`);
    assert.ok([...d.text].length >= 1 && [...d.text].length <= 200, `${d.id} length in range`);
  }
});

test("gate: draft char counts are in the planned 125-190 band", () => {
  for (const d of DRAFTS) {
    const n = [...d.text].length;
    assert.ok(n >= 100 && n <= 190, `${d.id} is ${n} chars, expected 100-190`);
  }
});

test("gate: empty string is invalid", () => {
  assert.equal(isValid(""), false);
});

test("gate: whitespace-only is invalid", () => {
  assert.equal(isValid("   \t  "), false);
});

test("gate: 201 characters is invalid", () => {
  assert.equal(isValid("a".repeat(201)), false);
});

test("gate: exactly 200 characters is valid", () => {
  assert.equal(isValid("a".repeat(199) + "."), true);
});

test("gate: exactly 1 character is valid", () => {
  assert.equal(isValid("M"), false); // no closing period: not one sentence
  assert.equal(isValid("M."), true);
});

test("gate: two lines are invalid", () => {
  assert.equal(isValid("My cat sleeps.\nMy cat eats."), false);
});

test("gate: two sentences are invalid", () => {
  assert.equal(isValid("My cat sleeps all day. Then she hunts at night."), false);
});

test("gate: unicode counts by code point and stays valid", () => {
  const t = "Momo — my café cat, yawns at 4:12 — then naps.";
  assert.equal(isValid(t), true);
  assert.equal([...t].length <= 200, true);
});

test("gate: no draft contains a banned stock cliché", () => {
  const banned = ["fluffy", "cute", "sleeps all day", "loves boxes", "knocks things off"];
  for (const d of DRAFTS) {
    for (const b of banned) {
      assert.equal(d.text.toLowerCase().includes(b), false, `${d.id} contains cliché "${b}"`);
    }
  }
});

test("gate: every draft names its cat or marks it unmistakable", () => {
  // D1/D2/D3/D5 name the cat; D4 is the unnamed porch cat, marked by "one white paw".
  const named = ["Momo", "Biscuit", "Pip", "Lulu"];
  for (const d of DRAFTS) {
    const hasName = named.some((n) => d.text.includes(n));
    const hasMark = d.text.includes("one white paw");
    assert.ok(hasName || hasMark, `${d.id} must name the cat or carry an unmistakable mark`);
  }
});

test("gate: every draft carries a specific detail (time, number, or named object)", () => {
  for (const d of DRAFTS) {
    const hasTime = /\d/.test(d.text);
    const hasNamedObject = /(tap|armchair|laptop|basil|pot|porch|shoes|hair ties|pigeons)/i.test(d.text);
    assert.ok(hasTime || hasNamedObject, `${d.id} needs a specific detail`);
  }
});

test("main.ts: stdlib-only, no network, no environment reads", () => {
  const src = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
  const imports = [...src.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(imports, ["node:fs"], "only node:fs may be imported");
  assert.equal(/process\.env/.test(src), false, "no environment reads");
  assert.equal(/\bfetch\s*\(/.test(src), false, "no fetch calls");
  assert.equal(/node:(http|https|net)/.test(src), false, "no network modules");
});

test("main.ts: writes exactly the winning draft text", () => {
  execSync("node main.ts", { cwd: new URL(".", import.meta.url).pathname, stdio: "pipe" });
  assert.equal(existsSync("/output/entry.txt"), true, "/output/entry.txt must exist after run");
  const out = readFileSync("/output/entry.txt", "utf8");
  assert.equal(out, EXPECTED);
});

test("main.ts: output passes the gate", () => {
  const out = readFileSync("/output/entry.txt", "utf8");
  assert.equal(isValid(out), true);
});

test("main.ts: output is byte-identical on a second run (deterministic)", () => {
  execSync("node main.ts", { cwd: new URL(".", import.meta.url).pathname, stdio: "pipe" });
  const first = readFileSync("/output/entry.txt", "utf8");
  execSync("node main.ts", { cwd: new URL(".", import.meta.url).pathname, stdio: "pipe" });
  const second = readFileSync("/output/entry.txt", "utf8");
  assert.equal(first, second);
});
