import { type ReactNode } from "react";
/** An identity provider with a sign-in mark. */
export type SignInProvider = "google";
export interface ProviderSignInButtonProps {
    readonly provider: SignInProvider;
    /** The server address that starts the sign-in. The click opens it. */
    readonly href: string;
    readonly children: ReactNode;
    /** Runs before the browser leaves the page. */
    readonly onNavigate?: () => void;
    readonly className?: string;
}
/** A link that starts the sign-in with an identity provider. */
export declare function ProviderSignInButton({ provider, href, children, onNavigate, className, }: ProviderSignInButtonProps): import("react").JSX.Element;
//# sourceMappingURL=ProviderSignInButton.d.ts.map