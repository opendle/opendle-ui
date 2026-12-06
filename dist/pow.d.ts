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
/** Solve a SHA-256 proof-of-work challenge with WebCrypto. */
export declare function solvePowChallenge(challenge: PowChallenge, options?: SolvePowOptions): Promise<PowSolution>;
//# sourceMappingURL=pow.d.ts.map