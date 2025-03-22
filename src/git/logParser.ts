import { execFileSync } from "node:child_process";
import type { FileChange, GitCommit } from "../types.js";

export const COMMIT_RECORD_PREFIX = "__ARCHAEOLOGY_COMMIT__";
export const FIELD_SEPARATOR = "\x1f";

export interface GitLogOptions {
  readonly repoPath: string;
  readonly since?: string;
}

export function normalizeGitPath(rawPath: string): string {
  const trimmed = rawPath.trim().replace(/^"(.*)"$/, "$1").replace(/\\/g, "/");
  const braceRename = /^(.*)\{[^}]* => ([^}]*)\}(.*)$/.exec(trimmed);
  if (braceRename) {
    const prefix = braceRename[1] ?? "";
    const nextPart = braceRename[2] ?? "";
    const suffix = braceRename[3] ?? "";
    return `${prefix}${nextPart}${suffix}`.replace(/\/+/g, "/");
  }
  const simpleRename = /^.+ => (.+)$/.exec(trimmed);
  if (simpleRename && simpleRename[1]) {
    return simpleRename[1].trim();
  }
  return trimmed;
}

export function buildGitLogArgs(since?: string): string[] {
  const format = [
    COMMIT_RECORD_PREFIX,
    "%H",
    "%an",
    "%ae",
    "%aI",
    "%s",
  ].join(FIELD_SEPARATOR);

  const args = ["log", "--no-merges", "--numstat", `--pretty=format:${format}`];
  if (since && since.trim().length > 0) {
    args.push(`--since=${since.trim()}`);
  }
  return args;
}

export function parseGitLogOutput(raw: string): GitCommit[] {
  const commits: GitCommit[] = [];
  const lines = raw.split(/\r?\n/);

  let current: {
    hash: string;
    authorName: string;
    authorEmail: string;
    timestamp: Date;
    subject: string;
    files: FileChange[];
  } | null = null;

  for (const line of lines) {
    if (line.startsWith(COMMIT_RECORD_PREFIX + FIELD_SEPARATOR)) {
      if (current) {
        commits.push(current);
      }
      const parts = line.split(FIELD_SEPARATOR);
      const hash = parts[1] ?? "";
      const authorName = parts[2] ?? "Unknown";
      const authorEmail = parts[3] ?? "";
      const isoDate = parts[4] ?? "";
      const subject = parts[5] ?? "";
      const timestamp = new Date(isoDate);
      current = {
        hash,
        authorName,
        authorEmail,
        timestamp: Number.isNaN(timestamp.getTime()) ? new Date(0) : timestamp,
        subject,
        files: [],
      };
      continue;
    }

    if (!current || line.trim().length === 0) {
      continue;
    }

    const match = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(line);
    if (!match) {
      continue;
    }

    const insRaw = match[1] ?? "0";
    const delRaw = match[2] ?? "0";
    const isBinary = insRaw === "-" || delRaw === "-";
    const insertions = isBinary ? 0 : Number.parseInt(insRaw, 10);
    const deletions = isBinary ? 0 : Number.parseInt(delRaw, 10);
    const filePath = normalizeGitPath(match[3] ?? "");
    if (filePath.length > 0) {
      current.files.push({
        path: filePath,
        insertions,
        deletions,
        isBinary,
      });
    }
  }

  if (current) {
    commits.push(current);
  }

  return commits;
}

export function readGitLog(options: GitLogOptions): GitCommit[] {
  const args = buildGitLogArgs(options.since);
  try {
    const output = execFileSync("git", args, {
      cwd: options.repoPath,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
    return parseGitLogOutput(output);
  } catch (error) {
    const stderr =
      error && typeof error === "object" && "stderr" in error
        ? String((error as { stderr: unknown }).stderr)
        : "";
    if (/does not have any commits yet/i.test(stderr)) {
      return [];
    }
    throw new Error(`Failed to read git log in ${options.repoPath}: ${stderr.trim() || String(error)}`);
  }
}
