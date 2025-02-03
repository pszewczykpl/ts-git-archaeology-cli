import test from "node:test";
import assert from "node:assert/strict";
import { analyzeCoupling } from "../src/analyzers/couplingAnalyzer.js";
import type { GitCommit } from "../src/types.js";

function mkCommit(hash: string, paths: string[]): GitCommit {
  return {
    hash,
    authorName: "Alice",
    authorEmail: "alice@example.com",
    timestamp: new Date("2025-02-01T10:00:00Z"),
    subject: hash,
    files: paths.map((path) => ({ path, insertions: 5, deletions: 2, isBinary: false })),
  };
}

test("analyzeCoupling computes shared commits, support, and confidence", () => {
  const commits = [
    mkCommit("1", ["src/schema.ts", "src/validator.ts"]),
    mkCommit("2", ["src/schema.ts", "src/validator.ts", "README.md"]),
    mkCommit("3", ["src/schema.ts", "src/validator.ts"]),
    mkCommit("4", ["README.md"]),
  ];

  const edges = analyzeCoupling(commits, { minSharedCommits: 2 });
  assert.equal(edges.length, 1);
  assert.equal(edges[0]?.fileA, "src/schema.ts");
  assert.equal(edges[0]?.fileB, "src/validator.ts");
  assert.equal(edges[0]?.sharedCommits, 3);
  assert.equal(edges[0]?.confidence, 1);
  assert.equal(edges[0]?.support, 0.75);
});

test("analyzeCoupling ignores bulk formatting commits exceeding maxFilesPerCommit", () => {
  const bulkFiles = Array.from({ length: 10 }, (_, idx) => `src/f${idx}.ts`);
  const commits = [
    mkCommit("bulk-1", bulkFiles),
    mkCommit("bulk-2", bulkFiles),
    mkCommit("normal-1", ["src/a.ts", "src/b.ts"]),
    mkCommit("normal-2", ["src/a.ts", "src/b.ts"]),
  ];

  const edges = analyzeCoupling(commits, { minSharedCommits: 2, maxFilesPerCommit: 5 });
  assert.equal(edges.length, 1);
  assert.equal(edges[0]?.fileA, "src/a.ts");
  assert.equal(edges[0]?.fileB, "src/b.ts");
});
