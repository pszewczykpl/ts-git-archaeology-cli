import { analyzeBusFactor } from "./analyzers/busFactorAnalyzer.js";
import { analyzeChurn } from "./analyzers/churnAnalyzer.js";
import { analyzeCoupling } from "./analyzers/couplingAnalyzer.js";
import { analyzeHeatmap } from "./analyzers/heatmapAnalyzer.js";
import { readGitLog } from "./git/logParser.js";
import type { ArchaeologyReport, GitCommit } from "./types.js";

export interface AnalyzeOptions {
  readonly repoPath: string;
  readonly since?: string;
  readonly top?: number;
  readonly minSharedCommits?: number;
}

export function buildReportFromCommits(
  commits: readonly GitCommit[],
  options: AnalyzeOptions,
): ArchaeologyReport {
  const top = options.top ?? 10;
  const uniqueAuthors = new Set<string>();
  const uniqueFiles = new Set<string>();

  for (const commit of commits) {
    uniqueAuthors.add(commit.authorEmail || commit.authorName);
    for (const file of commit.files) {
      uniqueFiles.add(file.path);
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    repository: options.repoPath,
    ...(options.since ? { since: options.since } : {}),
    commitCount: commits.length,
    authorCount: uniqueAuthors.size,
    fileCount: uniqueFiles.size,
    churnHotspots: analyzeChurn(commits, { top }),
    couplingEdges: analyzeCoupling(commits, {
      top,
      minSharedCommits: options.minSharedCommits ?? 2,
    }),
    busFactors: analyzeBusFactor(commits, { top }),
    heatmap: analyzeHeatmap(commits),
  };
}

export function analyzeRepository(options: AnalyzeOptions): ArchaeologyReport {
  const commits = readGitLog({
    repoPath: options.repoPath,
    ...(options.since ? { since: options.since } : {}),
  });
  return buildReportFromCommits(commits, options);
}
