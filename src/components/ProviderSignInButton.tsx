import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";

import { classes } from "./classes.js";

/** An identity provider with a sign-in mark. */
export type SignInProvider = "google";

interface ProviderMark {
  readonly viewBox: string;
  /** Each path keeps the colour that the provider brand rules require. */
  readonly paths: readonly { readonly d: string; readonly fill: string }[];
}

const PROVIDER_MARKS: Readonly<Record<SignInProvider, ProviderMark>> = {
  google: {
    viewBox: "0 0 48 48",
    paths: [
      {
        fill: "#EA4335",
        d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z",
      },
      {
        fill: "#4285F4",
        d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z",
      },
      {
        fill: "#FBBC05",
        d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z",
      },
      {
        fill: "#34A853",
        d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z",
      },
    ],
  },
};

export interface ProviderSignInButtonProps {
  readonly provider: SignInProvider;
  /** The server address that starts the sign-in. The click opens it. */
  readonly href: string;
  readonly children: ReactNode;
  /** Runs before the browser leaves the page. */
  readonly onNavigate?: () => void;
  readonly className?: string;
}

/** True for a click that a browser opens in the same tab. */
function plainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  );
}

/** A link that starts the sign-in with an identity provider. */
export function ProviderSignInButton({
  provider,
  href,
  children,
  onNavigate,
  className,
}: ProviderSignInButtonProps) {
  const [pending, setPending] = useState(false);
  // Two clicks in one task both run before the pending state renders.
  const started = useRef(false);
  const mark = PROVIDER_MARKS[provider];

  // The Back button can show this page again from the back-forward cache.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      started.current = false;
      setPending(false);
    };
    window.addEventListener("pageshow", reset);
    return () => {
      window.removeEventListener("pageshow", reset);
    };
  }, []);

  const startNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    if (started.current) {
      event.preventDefault();
      return;
    }
    if (event.defaultPrevented || !plainClick(event)) return;
    started.current = true;
    onNavigate?.();
    setPending(true);
  };

  return (
    <a
      aria-busy={pending || undefined}
      aria-disabled={pending || undefined}
      className={classes(
        "od-button",
        "od-button-secondary",
        "od-provider-sign-in",
        className,
      )}
      data-loading={pending || undefined}
      data-provider={provider}
      href={href}
      onClick={startNavigation}
    >
      {pending ? (
        <span aria-hidden="true" className="od-loading-ring" />
      ) : (
        <svg
          aria-hidden="true"
          className="od-provider-sign-in-mark"
          focusable="false"
          viewBox={mark.viewBox}
        >
          {mark.paths.map((path) => (
            <path d={path.d} fill={path.fill} key={path.d} />
          ))}
        </svg>
      )}
      {children}
    </a>
  );
}
