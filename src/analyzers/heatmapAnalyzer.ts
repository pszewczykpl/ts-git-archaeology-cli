import type { GitCommit, HeatmapSummary } from "../types.js";

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function analyzeHeatmap(commits: readonly GitCommit[]): HeatmapSummary {
  const grid: number[][] = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
  const authorCounts = new Map<string, number>();

  for (const commit of commits) {
    const day = commit.timestamp.getUTCDay();
    const hour = commit.timestamp.getUTCHours();
    const row = grid[day];
    if (row) {
      row[hour] = (row[hour] ?? 0) + 1;
    }
    const author = commit.authorName || commit.authorEmail || "Unknown";
    authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1);
  }

  let peakDayIdx = 0;
  let peakHour = 0;
  let peakCount = 0;

  for (let d = 0; d < 7; d += 1) {
    for (let h = 0; h < 24; h += 1) {
      const value = grid[d]?.[h] ?? 0;
      if (value > peakCount) {
        peakCount = value;
        peakDayIdx = d;
        peakHour = h;
      }
    }
  }

  const totalCommits = commits.length;
  const denom = Math.max(1, totalCommits);
  const byAuthor = [...authorCounts.entries()]
    .map(([author, count]) => ({
      author,
      commits: count,
      share: Number((count / denom).toFixed(4)),
    }))
    .sort((a, b) => b.commits - a.commits || a.author.localeCompare(b.author));

  return {
    totalCommits,
    byWeekdayHour: grid,
    byAuthor,
    peakWeekday: WEEKDAY_LABELS[peakDayIdx] ?? "Sun",
    peakHour,
    peakCount,
  };
}
