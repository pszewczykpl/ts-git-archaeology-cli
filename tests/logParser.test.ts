import test from "node:test";
import assert from "node:assert/strict";
import { COMMIT_RECORD_PREFIX, FIELD_SEPARATOR, parseGitLogOutput } from "../src/git/logParser.js";

function header(hash: string, author: string, email: string, date: string, subject: string): string {
  return [COMMIT_RECORD_PREFIX, hash, author, email, date, subject].join(FIELD_SEPARATOR);
}

test("parseGitLogOutput parses multiple commits with numstat records", () => {
  const raw = [
    header("aaa111", "Alice", "alice@example.com", "2025-01-10T10:00:00+01:00", "feat: add engine"),
    "42\t5\tsrc/engine.ts",
    "10\t0\tsrc/utils.ts",
    "",
    header("bbb222", "Bob", "bob@example.com", "2025-01-11T15:30:00+01:00", "fix: edge case"),
    "3\t2\tsrc/engine.ts",
  ].join("\n");

  const commits = parseGitLogOutput(raw);
  assert.equal(commits.length, 2);
  assert.equal(commits[0]?.hash, "aaa111");
  assert.equal(commits[0]?.files.length, 2);
  assert.deepEqual(commits[0]?.files[0], {
    path: "src/engine.ts",
    insertions: 42,
    deletions: 5,
    isBinary: false,
  });
});
