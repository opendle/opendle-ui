/** The choices that a token of this role uses. */
export function tokenChoices(choices, role) {
    return choices.filter((choice) => choice.roles === undefined ||
        (role !== undefined && choice.roles.includes(role)));
}
//# sourceMappingURL=apiTokenChoices.js.map