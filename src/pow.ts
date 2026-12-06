/** Challenge payload returned by a proof-of-work endpoint. */
export interface PowChallenge {
  algorithm: "SHA-256";
  challenge: string;
  max_number: number;
  salt: string;
  signature: string;
}

/** Solved proof-of-work payload to submit with a protected request. */
export interface PowSolution {
  algorithm: "SHA-256";
  challenge: string;
  number: number;
  salt: string;
  signature: string;
}

/** Optional controls for proof-of-work calculation. */
export interface SolvePowOptions {
  signal?: AbortSignal;
  batchSize?: number;
}

const DEFAULT_BATCH_SIZE = 500;

function createAbortError(): Error {
  const error = new Error("Proof-of-work calculation was cancelled.");
  error.name = "AbortError";
  return error;
}

function assertNonEmptyString(value: unknown, field: string): void {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Proof-of-work ${field} must be a non-empty string.`);
  }
}

function assertValidChallenge(input: unknown): void {
  if (typeof input !== "object" || input === null) {
    throw new Error("Proof-of-work challenge must be an object.");
  }
  const candidate = input as Record<string, unknown>;
  if (candidate.algorithm !== "SHA-256") {
    throw new Error("Proof-of-work algorithm must be SHA-256.");
  }
  if (
    typeof candidate.max_number !== "number" ||
    !Number.isSafeInteger(candidate.max_number) ||
    candidate.max_number < 0
  ) {
    throw new Error(
      "Proof-of-work max_number must be a non-negative safe integer.",
    );
  }
  assertNonEmptyString(candidate.challenge, "challenge");
  assertNonEmptyString(candidate.salt, "salt");
  assertNonEmptyString(candidate.signature, "signature");
}

function resolveBatchSize(batchSize: number | undefined): number {
  if (batchSize === undefined) {
    return DEFAULT_BATCH_SIZE;
  }
  if (!Number.isSafeInteger(batchSize) || batchSize < 1) {
    throw new Error("Proof-of-work batchSize must be a positive safe integer.");
  }
  return batchSize;
}

function yieldToEventLoop(): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let hex = "";
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return hex;
}

/** Solve a SHA-256 proof-of-work challenge with WebCrypto. */
export async function solvePowChallenge(
  challenge: PowChallenge,
  options?: SolvePowOptions,
): Promise<PowSolution> {
  assertValidChallenge(challenge);
  const batchSize = resolveBatchSize(options?.batchSize);
  const signal = options?.signal;
  if (signal?.aborted) {
    throw createAbortError();
  }

  const subtle = (globalThis as { crypto?: Crypto }).crypto?.subtle;
  if (subtle === undefined) {
    throw new Error("WebCrypto SubtleCrypto is not available.");
  }

  const encoder = new TextEncoder();
  const target = challenge.challenge.toLowerCase();

  for (let n = 0; n <= challenge.max_number; n += 1) {
    if (signal?.aborted) {
      throw createAbortError();
    }
    if (n > 0 && n % batchSize === 0) {
      await yieldToEventLoop();
      if (signal?.aborted) {
        throw createAbortError();
      }
    }
    const digest = await subtle.digest(
      "SHA-256",
      encoder.encode(`${challenge.salt}${String(n)}`),
    );
    if (toHex(digest) === target) {
      return {
        algorithm: "SHA-256",
        challenge: challenge.challenge,
        number: n,
        salt: challenge.salt,
        signature: challenge.signature,
      };
    }
  }

  throw new Error("No proof-of-work solution found within max_number.");
}
