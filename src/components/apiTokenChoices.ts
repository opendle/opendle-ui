import type { RadioGroupOption } from "./RadioGroup.js";

/** One more setting of a token with a fixed set of values, for example a mode. */
export interface ApiTokenChoice {
  readonly id: string;
  readonly label: string;
  readonly options: readonly RadioGroupOption[];
  /** The value of a new token. */
  readonly defaultValue: string;
  /** The roles that use the choice. Without it, each role uses it. */
  readonly roles?: readonly string[];
  readonly onChange: (tokenId: string, value: string) => Promise<void>;
}

/** The choices that a token of this role uses. */
export function tokenChoices(
  choices: readonly ApiTokenChoice[],
  role: string | undefined,
): readonly ApiTokenChoice[] {
  return choices.filter(
    (choice) =>
      choice.roles === undefined ||
      (role !== undefined && choice.roles.includes(role)),
  );
}
