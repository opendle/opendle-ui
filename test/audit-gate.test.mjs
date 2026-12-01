import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const gate = fileURLToPath(
  new URL("../scripts/audit-gate.mjs", import.meta.url),
);
const report = fileURLToPath(
  new URL("../scripts/tests/fixtures/npm-audit.json", import.meta.url),
);
const directory = mkdtempSync(join(tmpdir(), "opendle-audit-gate-"));

function run(exceptions, args = ["--report", report]) {
  const path = join(directory, "exceptions.json");
  writeFileSync(path, JSON.stringify(exceptions));
  return spawnSync(process.execPath, [gate, path, ...args], {
    encoding: "utf8",
  });
}

const exception = {
  id: "GHSA-ghv9-86vm-4v8m",
  until: "2999-01-01",
  reason: "Test exception.",
};

test("the audit gate accepts a high advisory only with a valid exception", () => {
  assert.equal(run([exception]).status, 0);
  const without = run([]);
  assert.equal(without.status, 1);
  assert.match(without.stderr, /critical cross-spawn: .*GHSA-ghv9-86vm-4v8m/);
  // A moderate advisory does not fail the gate.
  assert.doesNotMatch(without.stderr, /glob/);
});

test("the audit gate fails on an expired or invalid exception", () => {
  const expired = run([{ ...exception, until: "2000-01-01" }]);
  assert.equal(expired.status, 1);
  assert.match(expired.stderr, /exception ended 2000-01-01/);
  assert.equal(run([{ ...exception, reason: "" }]).status, 1);
  assert.equal(run([{ ...exception, id: "../x" }]).status, 1);
  assert.equal(run([exception], ["--report"]).status, 2);
});
