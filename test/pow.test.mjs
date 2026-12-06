import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { solvePowChallenge } from "../dist/index.js";

function makeChallenge(salt, secretNumber, maxNumber, overrides = {}) {
  const challenge = createHash("sha256")
    .update(`${salt}${secretNumber}`)
    .digest("hex");
  return {
    algorithm: "SHA-256",
    challenge,
    max_number: maxNumber,
    salt,
    signature: "sig-test-01",
    ...overrides,
  };
}

test("solvePowChallenge solves a real SHA-256 challenge", async () => {
  const challenge = makeChallenge("salt-alpha-123?", 42, 100);
  const solution = await solvePowChallenge(challenge);
  assert.deepEqual(solution, {
    algorithm: "SHA-256",
    challenge: challenge.challenge,
    number: 42,
    salt: "salt-alpha-123?",
    signature: "sig-test-01",
  });
});

test("solvePowChallenge matches uppercase hex challenges and zero solution", async () => {
  const raw = makeChallenge("zero-salt", 0, 0);
  const challenge = { ...raw, challenge: raw.challenge.toUpperCase() };
  const solution = await solvePowChallenge(challenge);
  assert.equal(solution.number, 0);
  assert.equal(solution.challenge, challenge.challenge);
});

test("solvePowChallenge fails when no solution exists within max_number", async () => {
  const challenge = makeChallenge("salt-miss", 25, 10);
  await assert.rejects(
    solvePowChallenge(challenge),
    /No proof-of-work solution found/,
  );
});

test("solvePowChallenge cancels before work when AbortSignal is already aborted", async () => {
  const controller = new AbortController();
  controller.abort();
  const challenge = makeChallenge("salt-abort-early", 5, 100);
  await assert.rejects(
    solvePowChallenge(challenge, { signal: controller.signal }),
    (error) => error instanceof Error && error.name === "AbortError",
  );
});

test("solvePowChallenge cancels during work via AbortController", async () => {
  const controller = new AbortController();
  const challenge = makeChallenge("salt-abort-mid", 50000, 100000);
  const promise = solvePowChallenge(challenge, {
    signal: controller.signal,
    batchSize: 5,
  });
  setTimeout(() => {
    controller.abort();
  }, 0);
  await assert.rejects(
    promise,
    (error) => error instanceof Error && error.name === "AbortError",
  );
});

test("solvePowChallenge rejects invalid challenge input and batchSize", async () => {
  const valid = makeChallenge("salt-valid", 1, 10);
  const invalidCases = [
    [null, /must be an object/],
    [{ ...valid, algorithm: "SHA-512" }, /algorithm/],
    [{ ...valid, max_number: -1 }, /max_number/],
    [{ ...valid, max_number: 1.5 }, /max_number/],
    [{ ...valid, max_number: Number.NaN }, /max_number/],
    [{ ...valid, challenge: "" }, /challenge/],
    [{ ...valid, challenge: "   " }, /challenge/],
    [{ ...valid, salt: "" }, /salt/],
    [{ ...valid, signature: "" }, /signature/],
  ];
  for (const [input, pattern] of invalidCases) {
    await assert.rejects(solvePowChallenge(input), pattern);
  }
  await assert.rejects(solvePowChallenge(valid, { batchSize: 0 }), /batchSize/);
  await assert.rejects(
    solvePowChallenge(valid, { batchSize: 2.5 }),
    /batchSize/,
  );
});
