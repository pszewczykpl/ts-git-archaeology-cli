import test from "node:test";
import assert from "node:assert/strict";
import { analyzeChurn } from "../src/analyzers/churnAnalyzer.js";
import type { GitCommit } from "../src/types.js";

const sampleCommits: GitCommit[] = [
  {
    hash: "1",
    authorName: "Alice",
    authorEmail: "alice@example.com",
    timestamp: new Date("2025-01-10T10:00:00Z"),
    subject: "init",
    files: [
      { path: "src/core.ts", insertions: 100, deletions: 0, isBinary: false },
      { path: "README.md", insertions: 20, deletions: 0, isBinary: false },
    ],
  },
  {
    hash: "2",
    authorName: "Bob",
    authorEmail: "bob@example.com",
    timestamp: new Date("2025-01-12T10:00:00Z"),
    subject: "refactor core",
    files: [
      { path: "src/core.ts", insertions: 35, deletions: 25, isBinary: false },
    ],
  },
  {
    hash: "3",
    authorName: "Alice",
    authorEmail: "alice@example.com",
    timestamp: new Date("2025-01-15T10:00:00Z"),
    subject: "fix core",
    files: [
      { path: "src/core.ts", insertions: 10, deletions: 5, isBinary: false },
    ],
  },
];

test("analyzeChurn ranks frequently modified high-volume files first", () => {
  const hotspots = analyzeChurn(sampleCommits, { top: 5 });
  assert.equal(hotspots.length, 2);
  assert.equal(hotspots[0]?.path, "src/core.ts");
  assert.equal(hotspots[0]?.commits, 3);
  assert.equal(hotspots[0]?.totalLinesChanged, 175);
  assert.ok((hotspots[0]?.churnScore ?? 0) > (hotspots[1]?.churnScore ?? 0));
});
