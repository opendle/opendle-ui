export declare const secretCopyError = "The browser could not copy the secret. Select and copy it manually.";
declare function copyWithBrowser(value: string): Promise<void>;
export declare function useSecretCopy(secret: string, copySecret?: typeof copyWithBrowser, onCopyError?: (error: unknown) => void): {
    copy: () => Promise<void>;
    copyStatus: "copied" | "failed" | "idle";
};
export {};
//# sourceMappingURL=useSecretCopy.d.ts.map