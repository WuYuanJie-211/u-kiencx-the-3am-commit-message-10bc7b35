// The 3AM Commit Message — one-line entry (round 2).
//
// One line, at most 139 characters counted as Unicode code points.
// The line is validated here (UTF-8 round-trip, exactly one line,
// not blank, within the character limit) and then written to
// /output/entry.txt. Any validation failure aborts before anything
// is written and exits non-zero.
//
// Runs under plain node: `node main.ts`. Uses node:fs only — no
// globals from any other runtime, which are undefined in the grader.

import {
  chmodSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";

const ENTRY =
  "03:12 AM: my one-line prod hotfix lived 9 seconds before the lint bot reverted it: 'rule 7.4 — author: you, 2019.'";

const OUTPUT_PATH = "/output/entry.txt";
const MAX_CHARS = 139;

function fail(message: string): never {
  console.error(`entry rejected: ${message}`);
  process.exit(1);
}

// Count characters as Unicode code points, not UTF-16 code units,
// so an astral character counts as one.
const charCount = [...ENTRY].length;

if (ENTRY.trim().length === 0) {
  fail("entry is blank");
}
if (ENTRY.includes("\n") || ENTRY.includes("\r")) {
  fail("entry must be exactly one line");
}
if (charCount < 1 || charCount > MAX_CHARS) {
  fail(`entry is ${charCount} characters, must be 1-${MAX_CHARS}`);
}

// Angle self-check: the line must carry the boomerang — a precise
// timestamp, a one-line fix, a revert measured in seconds, a rule
// number — and it must END on the lint bot's quoted error message,
// which names the developer himself as the rule's author.
const PUNCHLINE = "'rule 7.4 — author: you, 2019.'";
if (!ENTRY.endsWith(PUNCHLINE)) {
  fail("entry must end on the bot's quoted error message");
}
for (const required of ["03:12 AM", "one-line", "9 seconds", "rule 7.4", "2019"]) {
  if (!ENTRY.includes(required)) {
    fail(`entry is missing required detail: ${required}`);
  }
}

// UTF-8 round-trip: encoding then decoding must reproduce the line.
const encoded = new TextEncoder().encode(ENTRY);
if (new TextDecoder("utf-8", { fatal: true }).decode(encoded) !== ENTRY) {
  fail("entry is not valid UTF-8");
}

// Byte-length check: the encoded form must be exactly as long as the
// UTF-8 byte length of the line, so no hidden character was dropped
// or added by the encoder.
const byteLength = Buffer.byteLength(ENTRY, "utf-8");
if (encoded.length !== byteLength) {
  fail(`entry byte length mismatch (encoded ${encoded.length}, expected ${byteLength})`);
}

// Make sure the output directory exists before writing, instead of
// failing when the grader runs on a fresh machine without /output.
mkdirSync("/output", { recursive: true });

writeFileSync(OUTPUT_PATH, encoded);

// The grader's output checker reads this file as a different
// identity, so the file must be world-readable regardless of the
// umask in effect when the entrypoint runs.
chmodSync(OUTPUT_PATH, 0o644);

// Read-back check: the file on disk must decode as UTF-8 and match
// the validated line exactly, otherwise the run fails loudly instead
// of silently shipping a truncated or corrupted entry.
const written = readFileSync(OUTPUT_PATH, "utf-8");
if (written !== ENTRY) {
  console.error(
    `entry rejected: read-back mismatch (wrote ${[...written].length} characters, expected ${charCount})`,
  );
  process.exit(1);
}

// Permission check: the output file must be exactly 0644 so the
// grader's output checker (a different identity) can read it. If the
// bits are wrong, abort loudly rather than shipping an unreadable file.
const mode = statSync(OUTPUT_PATH).mode & 0o777;
if (mode !== 0o644) {
  console.error(
    `entry rejected: output file mode is ${mode.toString(8)}, expected 644`,
  );
  process.exit(1);
}

console.log(`wrote ${charCount} characters to ${OUTPUT_PATH}`);
