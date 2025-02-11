import test from "node:test";
import assert from "node:assert/strict";
import { analyzeBusFactor, extractDirectory } from "../src/analyzers/busFactorAnalyzer.js";
import type { GitCommit } from "../src/types.js";

function mkCommit(hash: string, authorName: string, path: string): GitCommit {
  return {
    hash,
    authorName,
    authorEmail: `${authorName.toLowerCase()}@example.com`,
    timestamp: new Date("2025-02-10T10:00:00Z"),
    subject: hash,
    files: [{ path, insertions: 10, deletions: 2, isBinary: false }],
  };
}

test("extractDirectory normalizes root and nested paths", () => {
  assert.equal(extractDirectory("README.md"), ".");
  assert.equal(extractDirectory("src/cli.ts"), "src");
  assert.equal(extractDirectory("src/analyzers/churn.ts", 2), "src/analyzers");
  assert.equal(extractDirectory("src/analyzers/deep/file.ts", 2), "src/analyzers");
});

test("analyzeBusFactor identifies low bus-factor directories and shared ownership", () => {
  const commits = [
    mkCommit("1", "Alice", "src/payments/stripe.ts"),
    mkCommit("2", "Alice", "src/payments/webhook.ts"),
    mkCommit("3", "Alice", "src/payments/stripe.ts"),
    mkCommit("4", "Bob", "src/payments/stripe.ts"),
    mkCommit("5", "Alice", "src/ui/button.ts"),
    mkCommit("6", "Bob", "src/ui/modal.ts"),
    mkCommit("7", "Carol", "src/ui/table.ts"),
    mkCommit("8", "Dave", "src/ui/input.ts"),
  ];

  const factors = analyzeBusFactor(commits);
  const payments = factors.find((f) => f.directory === "src/payments");
  const ui = factors.find((f) => f.directory === "src/ui");

  assert.ok(payments);
  assert.equal(payments.busFactor, 1);
  assert.equal(payments.topAuthorShare, 0.75);

  assert.ok(ui);
  assert.equal(ui.busFactor, 2);
  assert.equal(ui.uniqueAuthors, 4);
});
