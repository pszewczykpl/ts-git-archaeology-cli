import test from "node:test";
import assert from "node:assert/strict";
import { analyzeHeatmap } from "../src/analyzers/heatmapAnalyzer.js";
import type { GitCommit } from "../src/types.js";

test("analyzeHeatmap aggregates UTC weekday-hour buckets and author shares", () => {
  const commits: GitCommit[] = [
    {
      hash: "1",
      authorName: "Alice",
      authorEmail: "alice@example.com",
      timestamp: new Date("2025-02-17T14:15:00Z"),
      subject: "a",
      files: [],
    },
    {
      hash: "2",
      authorName: "Alice",
      authorEmail: "alice@example.com",
      timestamp: new Date("2025-02-17T14:45:00Z"),
      subject: "b",
      files: [],
    },
    {
      hash: "3",
      authorName: "Bob",
      authorEmail: "bob@example.com",
      timestamp: new Date("2025-02-18T09:00:00Z"),
      subject: "c",
      files: [],
    },
  ];

  const summary = analyzeHeatmap(commits);
  assert.equal(summary.totalCommits, 3);
  assert.equal(summary.peakWeekday, "Mon");
  assert.equal(summary.peakHour, 14);
  assert.equal(summary.peakCount, 2);
  assert.equal(summary.byAuthor[0]?.author, "Alice");
  assert.equal(summary.byAuthor[0]?.commits, 2);
});
