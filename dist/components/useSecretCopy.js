import { useEffect, useRef, useState } from "react";
export const secretCopyError = "The browser could not copy the secret. Select and copy it manually.";
async function copyWithBrowser(value) {
    await navigator.clipboard.writeText(value);
}
export function useSecretCopy(secret, copySecret = copyWithBrowser, onCopyError) {
    const [copyStatus, setCopyStatus] = useState("idle");
    const active = useRef(true);
    useEffect(() => {
        active.current = true;
        return () => {
            active.current = false;
        };
    }, []);
    async function copy() {
        try {
            await copySecret(secret);
            if (active.current)
                setCopyStatus("copied");
        }
        catch (error) {
            if (active.current) {
                setCopyStatus("failed");
                onCopyError?.(error);
            }
        }
    }
    return { copy, copyStatus };
}
//# sourceMappingURL=useSecretCopy.js.map