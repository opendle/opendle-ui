import type { ReactNode } from "react";
export interface CodeSnippetProps {
    /** The text to show and to copy, for example a command or a file. */
    readonly value: string;
    /** A name above the code, for example the path of the file. */
    readonly caption?: ReactNode;
    /** Show a `$` prompt before a shell command. The copy omits it. */
    readonly shell?: boolean;
    readonly copyLabel?: string;
    readonly copiedLabel?: string;
    readonly className?: string;
}
/** Code that the user copies, for example a command or a configuration. */
export declare function CodeSnippet({ caption, className, copiedLabel, copyLabel, shell, value, }: CodeSnippetProps): import("react").JSX.Element;
//# sourceMappingURL=CodeSnippet.d.ts.map