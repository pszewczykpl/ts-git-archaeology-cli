import type { DirectoryAuthorShare, DirectoryBusFactor, GitCommit } from "../types.js";

export interface BusFactorOptions {
  readonly coverageThreshold?: number;
  readonly depth?: number;
  readonly top?: number;
}

export function extractDirectory(filePath: string, depth = 2): string {
  const parts = filePath.split("/").filter((p) => p.length > 0);
  if (parts.length <= 1) {
    return ".";
  }
  const dirParts = parts.slice(0, Math.min(parts.length - 1, Math.max(1, depth)));
  return dirParts.join("/");
}

export function analyzeBusFactor(
  commits: readonly GitCommit[],
  options: BusFactorOptions = {},
): DirectoryBusFactor[] {
  const threshold = options.coverageThreshold ?? 0.5;
  const depth = options.depth ?? 2;
  const dirAuthors = new Map<string, Map<string, number>>();

  for (const commit of commits) {
    const dirsInCommit = new Set<string>();
    for (const file of commit.files) {
      dirsInCommit.add(extractDirectory(file.path, depth));
    }

    const authorKey = commit.authorName || commit.authorEmail || "Unknown";
    for (const dir of dirsInCommit) {
      let authorMap = dirAuthors.get(dir);
      if (!authorMap) {
        authorMap = new Map<string, number>();
        dirAuthors.set(dir, authorMap);
      }
      authorMap.set(authorKey, (authorMap.get(authorKey) ?? 0) + 1);
    }
  }

  const results: DirectoryBusFactor[] = [];
  for (const [directory, authorMap] of dirAuthors.entries()) {
    const totalCommits = [...authorMap.values()].reduce((acc, n) => acc + n, 0);
    const authors: DirectoryAuthorShare[] = [...authorMap.entries()]
      .map(([author, count]) => ({
        author,
        commits: count,
        share: Number((count / totalCommits).toFixed(4)),
      }))
      .sort((a, b) => b.commits - a.commits || a.author.localeCompare(b.author));

    let covered = 0;
    let busFactor = 0;
    for (const entry of authors) {
      covered += entry.commits;
      busFactor += 1;
      if (covered / totalCommits >= threshold) {
        break;
      }
    }

    results.push({
      directory,
      totalCommits,
      uniqueAuthors: authors.length,
      busFactor,
      topAuthorShare: authors[0]?.share ?? 0,
      authors,
    });
  }

  results.sort((a, b) =>
    a.busFactor - b.busFactor ||
    b.totalCommits - a.totalCommits ||
    a.directory.localeCompare(b.directory)
  );

  return options.top !== undefined ? results.slice(0, Math.max(0, options.top)) : results;
}
