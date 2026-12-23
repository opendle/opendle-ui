import { jsx as _jsx } from "react/jsx-runtime";
import { Icon } from "./Icon.js";
/** The menu of a row: reconnect, the actions of the host, then disconnect. */
export function rowActions(item, labels, reconnect, onDisconnect) {
    return [
        ...(reconnect === null
            ? []
            : [
                {
                    id: "reconnect",
                    label: labels.reconnect,
                    icon: _jsx(Icon, { name: "retry", size: 15 }),
                    ...(typeof reconnect === "function"
                        ? { onSelect: reconnect }
                        : { href: reconnect.href }),
                },
            ]),
        ...(item.actions ?? []),
        {
            id: "disconnect",
            label: labels.disconnect,
            icon: _jsx(Icon, { name: "trash", size: 15 }),
            tone: "danger",
            onSelect: () => {
                onDisconnect(item);
            },
        },
    ];
}
//# sourceMappingURL=channelRowActions.js.map