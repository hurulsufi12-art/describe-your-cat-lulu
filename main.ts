// Describe Your Cat in One Line entry (v2).
// Writes one line (1-200 chars, UTF-8) to /output/entry.txt.
// Stdlib only: no network, no environment reads, no external files.
// v2 revision over v1 (D1 Momo, 151c): switched to the D5 Lulu draft and
// sharpened it — "collects one hair tie per shoe every night, as if she's
// charging me rent" adds a humour/motive turn (judge criterion 4) that v1's
// flat rule lacked, while keeping the heterochromia + kettle-chirp markers.
import { mkdirSync, writeFileSync } from "node:fs";

const TEXT =
  "Lulu chirps at pigeons like a broken kettle, has one green eye and one gold, and collects one hair tie per shoe every night, as if she's charging me rent.";

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", TEXT, "utf8");
