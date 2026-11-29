import { useEffect, useRef, useState } from "react";

export const secretCopyError =
  "The browser could not copy the secret. Select and copy it manually.";

async function copyWithBrowser(value: string): Promise<void> {
  await navigator.clipboard.writeText(value);
}

export function useSecretCopy(
  secret: string,
  copySecret = copyWithBrowser,
  onCopyError?: (error: unknown) => void,
) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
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
      if (active.current) setCopyStatus("copied");
    } catch (error) {
      if (active.current) {
        setCopyStatus("failed");
        onCopyError?.(error);
      }
    }
  }

  return { copy, copyStatus };
}
