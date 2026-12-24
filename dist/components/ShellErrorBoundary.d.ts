import { Component, type ReactNode } from "react";
export interface ShellErrorBoundaryProps {
    readonly children: ReactNode;
    readonly resetKey: unknown;
    readonly fallbackTitle?: ReactNode;
    readonly fallbackMessage?: ReactNode;
    readonly fallbackClassName?: string;
}
interface ShellErrorBoundaryState {
    readonly failed: boolean;
    readonly resetKey: unknown;
}
export declare class ShellErrorBoundary extends Component<ShellErrorBoundaryProps, ShellErrorBoundaryState> {
    state: ShellErrorBoundaryState;
    static getDerivedStateFromError(): Partial<ShellErrorBoundaryState>;
    static getDerivedStateFromProps(props: ShellErrorBoundaryProps, state: ShellErrorBoundaryState): Partial<ShellErrorBoundaryState> | null;
    componentDidCatch(): void;
    render(): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | Iterable<ReactNode> | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | import("react").ReactPortal | null | undefined> | null | undefined;
}
export {};
//# sourceMappingURL=ShellErrorBoundary.d.ts.map