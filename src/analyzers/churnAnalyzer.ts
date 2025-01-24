import type { ChurnHotspot, GitCommit } from "../types.js";

export interface ChurnOptions {
  readonly top?: number;
}

export function analyzeChurn(commits: readonly GitCommit[], options: ChurnOptions = {}): ChurnHotspot[] {
  const stats = new Map<string, { commits: number; insertions: number; deletions: number }>();

  for (const commit of commits) {
    const seenInCommit = new Set<string>();
    for (const file of commit.files) {
      const existing = stats.get(file.path) ?? { commits: 0, insertions: 0, deletions: 0 };
      if (!seenInCommit.has(file.path)) {
        existing.commits += 1;
        seenInCommit.add(file.path);
      }
      existing.insertions += file.insertions;
      existing.deletions += file.deletions;
      stats.set(file.path, existing);
    }
  }

  const results: ChurnHotspot[] = [];
  for (const [path, s] of stats.entries()) {
    const totalLinesChanged = s.insertions + s.deletions;
    const churnScore = Number((s.commits * (1 + Math.log1p(totalLinesChanged))).toFixed(2));
    results.push({
      path,
      commits: s.commits,
      insertions: s.insertions,
      deletions: s.deletions,
      totalLinesChanged,
      churnScore,
    });
  }

  results.sort((a, b) =>
    b.churnScore - a.churnScore ||
    b.commits - a.commits ||
    a.path.localeCompare(b.path)
  );

  const top = options.top;
  return top !== undefined ? results.slice(0, Math.max(0, top)) : results;
}
