#!/usr/bin/env node
// Fail on each high or critical npm advisory, except the advisories that an
// exception file accepts until a date. An expired exception fails.
//   node audit-gate.mjs [EXCEPTIONS.json] [--report AUDIT.json]
// EXCEPTIONS.json: [{"id": "GHSA-...", "until": "YYYY-MM-DD", "reason": "..."}]
// Without --report, the gate runs `npm audit --json` in the current directory.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
let reportPath = null;
const reportIndex = args.indexOf("--report");
if (reportIndex !== -1) {
  reportPath = args[reportIndex + 1];
  args.splice(reportIndex, 2);
}
if (args.length > 1 || reportPath === undefined) {
  console.error(
    "Usage: node audit-gate.mjs [EXCEPTIONS.json] [--report AUDIT.json]",
  );
  process.exit(2);
}

const today = new Date().toISOString().slice(0, 10);
const exceptions = new Map();
if (args[0] !== undefined) {
  for (const item of JSON.parse(readFileSync(args[0], "utf8"))) {
    if (
      !/^GHSA(-[a-z0-9]{4}){3}$/.test(item.id) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(item.until) ||
      typeof item.reason !== "string" ||
      item.reason === ""
    ) {
      console.error(`Exception not valid: ${JSON.stringify(item)}`);
      process.exit(1);
    }
    exceptions.set(item.id, item);
  }
}

const text =
  reportPath === null
    ? spawnSync("npm", ["audit", "--json"], { encoding: "utf8" }).stdout
    : readFileSync(reportPath, "utf8");
const report = JSON.parse(text);
if (report.vulnerabilities === undefined) {
  console.error(`npm audit gave no result: ${text.slice(0, 500)}`);
  process.exit(1);
}

const problems = new Set();
for (const [name, vulnerability] of Object.entries(report.vulnerabilities)) {
  for (const advisory of vulnerability.via) {
    // A string names another package of the report: it has its own entry.
    if (typeof advisory === "string") continue;
    if (!["high", "critical"].includes(advisory.severity)) continue;
    const id = advisory.url.split("/").at(-1);
    const exception = exceptions.get(id);
    if (exception !== undefined && today <= exception.until) continue;
    problems.add(
      `${advisory.severity} ${name}: ${advisory.title} ${advisory.url}` +
        (exception === undefined
          ? ""
          : ` (exception ended ${exception.until})`),
    );
  }
}
if (problems.size > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
console.log("No high or critical advisory without a valid exception.");
