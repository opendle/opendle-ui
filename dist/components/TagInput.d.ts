export interface TagInputProps {
    readonly value: readonly string[];
    readonly onChange: (value: readonly string[]) => void;
    /** The accessible name of the text input. */
    readonly label: string;
    /** The accessible name of a remove button. It gets the tag after it. */
    readonly removeLabel: string;
    /** The colour key, from 1 to 12, of each tag name. */
    readonly colors?: Readonly<Record<string, number>>;
    /** Known tags. The list under the input shows the tags that match the text. */
    readonly suggestions?: readonly string[];
    /** The text after the fixed prefix in the empty input. */
    readonly addLabel?: string;
    /**
     * The fixed mark before each tag and the input: `#` for a tag (the
     * default), `@` for an account handle. Spaces in a `#` tag become `-`.
     */
    readonly prefix?: "#" | "@";
    /** The accessible name of the option that adds a new tag, before the tag. */
    readonly createLabel?: string;
    /**
     * The most tags. When the value has them, the input does not show: a
     * remove makes room. Use `max={1}` for one account handle.
     */
    readonly max?: number;
    /**
     * A short text after each known tag in the list, for example the name of
     * the account of a handle. The text also matches a search.
     */
    readonly details?: Readonly<Record<string, string>>;
    readonly disabled?: boolean;
    readonly className?: string;
}
/**
 * A list of tags that the user edits in place. A fixed `#` (or `@` for
 * account handles) comes before the text. While the user types, a list
 * shows the known tags that match. The arrow keys move in the list, Enter
 * adds the active tag or else the typed tag, and a comma adds the typed tag. A typed tag that is a known tag adds
 * the known tag. Backspace in the empty input removes the last tag.
 */
export declare function TagInput({ addLabel, className, colors, createLabel, details, disabled, label, max, onChange, prefix, removeLabel, suggestions, value, }: TagInputProps): import("react").JSX.Element;
//# sourceMappingURL=TagInput.d.ts.map