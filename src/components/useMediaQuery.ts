import { useCallback, useSyncExternalStore } from "react";

function supported(): boolean {
  return typeof window !== "undefined" && "matchMedia" in window;
}

function serverValue(): boolean {
  return false;
}

/**
 * Whether the window matches a media query, for example
 * `(max-width: 720px)`. The component renders again when the answer
 * changes. Without a window, the answer is `false`.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!supported()) return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => {
        list.removeEventListener("change", onChange);
      };
    },
    [query],
  );
  const read = useCallback(
    () => supported() && window.matchMedia(query).matches,
    [query],
  );
  return useSyncExternalStore(subscribe, read, serverValue);
}
