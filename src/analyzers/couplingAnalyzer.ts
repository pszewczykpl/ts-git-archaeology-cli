import type { CouplingEdge, GitCommit } from "../types.js";

export interface CouplingOptions {
  readonly minSharedCommits?: number;
  readonly maxFilesPerCommit?: number;
  readonly top?: number;
}

export function analyzeCoupling(
  commits: readonly GitCommit[],
  options: CouplingOptions = {},
): CouplingEdge[] {
  const minShared = options.minSharedCommits ?? 2;
  const maxFilesPerCommit = options.maxFilesPerCommit ?? 40;
  const fileCommitCounts = new Map<string, number>();
  const pairCounts = new Map<string, number>();
  let consideredCommits = 0;

  for (const commit of commits) {
    const uniqueFiles = [...new Set(commit.files.map((f) => f.path))].sort();
    if (uniqueFiles.length === 0 || uniqueFiles.length > maxFilesPerCommit) {
      continue;
    }

    consideredCommits += 1;
    for (const file of uniqueFiles) {
      fileCommitCounts.set(file, (fileCommitCounts.get(file) ?? 0) + 1);
    }

    for (let i = 0; i < uniqueFiles.length; i += 1) {
      for (let j = i + 1; j < uniqueFiles.length; j += 1) {
        const a = uniqueFiles[i]!;
        const b = uniqueFiles[j]!;
        const key = `${a}\0${b}`;
        pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
      }
    }
  }

  const totalCommits = Math.max(1, consideredCommits);
  const edges: CouplingEdge[] = [];

  for (const [key, sharedCommits] of pairCounts.entries()) {
    if (sharedCommits < minShared) {
      continue;
    }
    const [fileA = "", fileB = ""] = key.split("\0");
    const commitsA = fileCommitCounts.get(fileA) ?? sharedCommits;
    const commitsB = fileCommitCounts.get(fileB) ?? sharedCommits;
    const denom = Math.max(commitsA, commitsB, 1);
    edges.push({
      fileA,
      fileB,
      sharedCommits,
      commitsA,
      commitsB,
      support: Number((sharedCommits / totalCommits).toFixed(4)),
      confidence: Number((sharedCommits / denom).toFixed(4)),
    });
  }

  edges.sort((a, b) =>
    b.confidence - a.confidence ||
    b.sharedCommits - a.sharedCommits ||
    a.fileA.localeCompare(b.fileA) ||
    a.fileB.localeCompare(b.fileB)
  );

  return options.top !== undefined ? edges.slice(0, Math.max(0, options.top)) : edges;
}
