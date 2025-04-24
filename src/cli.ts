#!/usr/bin/env node
import { resolve } from "node:path";
import { analyzeRepository } from "./analyzer.js";
import { formatJsonReport, formatMarkdownReport } from "./formatters/reportFormatter.js";

export interface CliArgs {
  readonly repoPath: string;
  readonly since?: string;
  readonly top: number;
  readonly format: "markdown" | "json";
  readonly help: boolean;
}

const MAX_TOP = 1000;

export function parseCliArgs(argv: readonly string[]): CliArgs {
  let repoPath = process.cwd();
  let since: string | undefined;
  let top = 10;
  let format: "markdown" | "json" = "markdown";
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--repo" && argv[i + 1]) {
      repoPath = resolve(argv[++i]!);
    } else if (arg === "--since" && argv[i + 1]) {
      const candidate = argv[++i]!.trim();
      if (candidate.length > 0) {
        since = candidate;
      }
    } else if (arg === "--top" && argv[i + 1]) {
      const parsed = Number.parseInt(argv[++i]!, 10);
      if (Number.isNaN(parsed) || parsed < 1) {
        throw new Error("--top must be a positive integer");
      }
      top = Math.min(parsed, MAX_TOP);
    } else if (arg === "--format" && argv[i + 1]) {
      const next = argv[++i]!;
      if (next !== "markdown" && next !== "json") {
        throw new Error("--format must be 'markdown' or 'json'");
      }
      format = next;
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }

  return {
    repoPath,
    ...(since ? { since } : {}),
    top,
    format,
    help,
  };
}

export function usageText(): string {
  return [
    "Usage: git-archaeology [options]",
    "",
    "Options:",
    "  --repo <path>           Path to git repository (default: current directory)",
    "  --since <date>          Git --since filter (e.g. '2025-01-01' or '90 days ago')",
    "  --top <n>               Number of rows per section (default: 10, max: 1000)",
    "  --format markdown|json  Output format (default: markdown)",
    "  -h, --help              Show this help message",
  ].join("\n");
}

export function runCli(argv: readonly string[]): number {
  try {
    const args = parseCliArgs(argv);
    if (args.help) {
      process.stdout.write(usageText() + "\n");
      return 0;
    }

    const report = analyzeRepository({
      repoPath: args.repoPath,
      ...(args.since ? { since: args.since } : {}),
      top: args.top,
    });

    const output = args.format === "json"
      ? formatJsonReport(report)
      : formatMarkdownReport(report);

    process.stdout.write(output);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n`);
    return 1;
  }
}

const isDirectRun = process.argv[1] && resolve(process.argv[1]).endsWith("cli.js");
if (isDirectRun) {
  process.exitCode = runCli(process.argv.slice(2));
}
