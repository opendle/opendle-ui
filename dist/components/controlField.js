export function controlClassName(name, className) {
    return ["od-form-control", name, className].filter(Boolean).join(" ");
}
export function isControlRequired(required, requirement) {
    return required === true || requirement === "required";
}
export function requirementProps(required, requirement) {
    const value = isControlRequired(required, requirement)
        ? "required"
        : requirement;
    return value ? { requirement: value } : {};
}
//# sourceMappingURL=controlField.js.map