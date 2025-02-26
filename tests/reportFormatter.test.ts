import test from "node:test";
import assert from "node:assert/strict";
import { formatJsonReport, formatMarkdownReport } from "../src/formatters/reportFormatter.js";
import type { ArchaeologyReport } from "../src/types.js";

const mockReport: ArchaeologyReport = {
  generatedAt: "2025-02-26T20:00:00.000Z",
  repository: "/tmp/demo",
  commitCount: 4,
  authorCount: 2,
  fileCount: 3,
  churnHotspots: [
    { path: "src/app.ts", commits: 4, insertions: 80, deletions: 20, totalLinesChanged: 100, churnScore: 22.46 },
  ],
  couplingEdges: [
    { fileA: "src/app.ts", fileB: "src/config.ts", sharedCommits: 3, commitsA: 4, commitsB: 3, support: 0.75, confidence: 0.75 },
  ],
  busFactors: [
    {
      directory: "src",
      totalCommits: 4,
      uniqueAuthors: 2,
      busFactor: 1,
      topAuthorShare: 0.75,
      authors: [{ author: "Alice", commits: 3, share: 0.75 }],
    },
  ],
  heatmap: {
    totalCommits: 4,
    byWeekdayHour: Array.from({ length: 7 }, (_, d) =>
      Array.from({ length: 24 }, (_, h) => (d === 1 && h === 10 ? 2 : 0))
    ),
    byAuthor: [{ author: "Alice", commits: 3, share: 0.75 }],
    peakWeekday: "Mon",
    peakHour: 10,
    peakCount: 2,
  },
};

test("formatMarkdownReport renders tables and ASCII heatmap", () => {
  const md = formatMarkdownReport(mockReport);
  assert.match(md, /# Git Archaeology Report/);
  assert.match(md, /\| `src\/app\.ts` \| 4 \| 80 \| 20 \| 22\.46 \|/);
  assert.match(md, /Peak window: \*\*Mon 10:00 UTC\*\*/);
});

test("formatJsonReport outputs parseable JSON", () => {
  const json = formatJsonReport(mockReport);
  const parsed = JSON.parse(json) as ArchaeologyReport;
  assert.equal(parsed.commitCount, 4);
  assert.equal(parsed.churnHotspots[0]?.path, "src/app.ts");
});
