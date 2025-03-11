import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { ArchaeologyReport } from "../src/types.js";

function gitIn(cwd: string, args: string[], env: Record<string, string> = {}): void {
  execFileSync("git", args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: "pipe",
  });
}

function writeAndCommit(
  cwd: string,
  files: Record<string, string>,
  author: string,
  email: string,
  date: string,
  msg: string,
): void {
  for (const [rel, body] of Object.entries(files)) {
    const full = join(cwd, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, body, "utf8");
  }
  gitIn(cwd, ["add", "-A"]);
  gitIn(cwd, ["commit", "-m", msg], {
    GIT_AUTHOR_NAME: author,
    GIT_AUTHOR_EMAIL: email,
    GIT_COMMITTER_NAME: author,
    GIT_COMMITTER_EMAIL: email,
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_DATE: date,
  });
}

test("CLI analyzes a real temporary git repository in JSON and Markdown formats", () => {
  const fixture = mkdtempSync(join(tmpdir(), "git-arch-e2e-"));
  try {
    gitIn(fixture, ["init", "-b", "main"]);
    writeAndCommit(
      fixture,
      { "src/api/client.ts": "export const v = 1;\n", "src/api/types.ts": "export type Id = string;\n" },
      "Alice",
      "alice@example.com",
      "2025-02-01T10:00:00Z",
      "feat: initial api",
    );
    writeAndCommit(
      fixture,
      { "src/api/client.ts": "export const v = 2;\n", "src/api/types.ts": "export type Id = number;\n" },
      "Alice",
      "alice@example.com",
      "2025-02-03T11:00:00Z",
      "refactor: numeric ids",
    );
    writeAndCommit(
      fixture,
      { "src/api/client.ts": "export const v = 3;\n", "docs/readme.md": "# Docs\n" },
      "Bob",
      "bob@example.com",
      "2025-02-05T14:00:00Z",
      "docs: update client",
    );

    const cliPath = join(process.cwd(), "dist", "src", "cli.js");
    const jsonOut = execFileSync(process.execPath, [cliPath, "--repo", fixture, "--format", "json", "--top", "5"], {
      encoding: "utf8",
    });

    const report = JSON.parse(jsonOut) as ArchaeologyReport;
    assert.equal(report.commitCount, 3);
    assert.equal(report.authorCount, 2);
    assert.equal(report.churnHotspots[0]?.path, "src/api/client.ts");
    assert.equal(report.couplingEdges[0]?.sharedCommits, 2);
    assert.equal(report.busFactors[0]?.directory, "src/api");

    const mdOut = execFileSync(process.execPath, [cliPath, "--repo", fixture, "--format", "markdown"], {
      encoding: "utf8",
    });
    assert.match(mdOut, /# Git Archaeology Report/);
    assert.match(mdOut, /src\/api\/client\.ts/);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});
