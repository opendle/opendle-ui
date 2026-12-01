#!/usr/bin/env node
// Run shell commands at the same time, at most `--jobs` at a time, in the
// given order. Keep the output of each command and print it whole, with its
// time, when the command ends. Exit 1 when a command fails.
//   node scripts/run-parallel.mjs [--jobs N] COMMAND...
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";

const args = process.argv.slice(2);
let jobs = Math.max(2, Math.floor(availableParallelism() / 2));
if (args[0] === "--jobs") {
  jobs = Number(args[1]);
  args.splice(0, 2);
}
if (!Number.isInteger(jobs) || jobs < 1 || args.length === 0) {
  console.error("Usage: node scripts/run-parallel.mjs [--jobs N] COMMAND...");
  process.exit(2);
}

const failed = [];
const queue = [...args];

function run(command) {
  return new Promise((resolve) => {
    const started = Date.now();
    const chunks = [];
    const child = spawn(command, {
      shell: "/bin/bash",
      stdio: ["ignore", "pipe", "pipe"],
    });
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.stderr.on("data", (chunk) => chunks.push(chunk));
    child.on("close", (code, signal) => {
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      const ok = code === 0;
      if (!ok) failed.push(command);
      // A passed command prints only its line: its output is noise.
      process.stdout.write(
        `=== ${ok ? "passed" : "FAILED"} (${seconds} s): ${command}\n` +
          (ok ? "" : Buffer.concat(chunks).toString() + (signal ?? "") + "\n"),
      );
      resolve();
    });
  });
}

async function worker() {
  for (let command = queue.shift(); command; command = queue.shift())
    await run(command);
}

await Promise.all(Array.from({ length: Math.min(jobs, args.length) }, worker));
if (failed.length > 0) {
  console.error(`=== Failed: ${failed.join(", ")}`);
  process.exit(1);
}
