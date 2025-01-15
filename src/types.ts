export interface FileChange {
  readonly path: string;
  readonly insertions: number;
  readonly deletions: number;
  readonly isBinary: boolean;
}

export interface GitCommit {
  readonly hash: string;
  readonly authorName: string;
  readonly authorEmail: string;
  readonly timestamp: Date;
  readonly subject: string;
  readonly files: readonly FileChange[];
}

export interface ChurnHotspot {
  readonly path: string;
  readonly commits: number;
  readonly insertions: number;
  readonly deletions: number;
  readonly totalLinesChanged: number;
  readonly churnScore: number;
}

export interface CouplingEdge {
  readonly fileA: string;
  readonly fileB: string;
  readonly sharedCommits: number;
  readonly commitsA: number;
  readonly commitsB: number;
  readonly support: number;
  readonly confidence: number;
}

export interface DirectoryAuthorShare {
  readonly author: string;
  readonly commits: number;
  readonly share: number;
}

export interface DirectoryBusFactor {
  readonly directory: string;
  readonly totalCommits: number;
  readonly uniqueAuthors: number;
  readonly busFactor: number;
  readonly topAuthorShare: number;
  readonly authors: readonly DirectoryAuthorShare[];
}

export interface HeatmapSummary {
  readonly totalCommits: number;
  readonly byWeekdayHour: readonly (readonly number[])[];
  readonly byAuthor: readonly {
    readonly author: string;
    readonly commits: number;
    readonly share: number;
  }[];
  readonly peakWeekday: string;
  readonly peakHour: number;
  readonly peakCount: number;
}

export interface ArchaeologyReport {
  readonly generatedAt: string;
  readonly repository: string;
  readonly since?: string;
  readonly commitCount: number;
  readonly authorCount: number;
  readonly fileCount: number;
  readonly churnHotspots: readonly ChurnHotspot[];
  readonly couplingEdges: readonly CouplingEdge[];
  readonly busFactors: readonly DirectoryBusFactor[];
  readonly heatmap: HeatmapSummary;
}
