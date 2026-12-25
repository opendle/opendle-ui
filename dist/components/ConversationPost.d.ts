import { type ReactNode, type Ref } from "react";
import type { NetworkName } from "./networks.js";
import { type PostDetailMedia, type PostPlayer } from "./PostMediaGallery.js";
export interface ConversationPostProps {
    readonly network: NetworkName;
    readonly title: ReactNode;
    /** The time, already formatted. */
    readonly when?: string;
    readonly text?: string;
    /** The pictures and the videos of the post. A video plays in its place. */
    readonly media?: readonly PostDetailMedia[];
    /** Short facts, for example "18.4K views". */
    readonly stats?: readonly string[];
    /** The address of the post on the network. With it, the title is a link. */
    readonly url?: string | null;
    readonly openLabel?: string;
    /** The button that shows all of a long text, and the one that shortens it. */
    readonly moreLabel?: string;
    readonly lessLabel?: string;
    readonly playLabel?: string;
    /** Play the video of the post from a time. */
    readonly playerRef?: Ref<PostPlayer>;
    readonly className?: string;
}
/** The post at the top of a conversation. */
export declare function ConversationPost({ className, lessLabel, media, moreLabel, network, openLabel, playLabel, playerRef, stats, text, title, url, when, }: ConversationPostProps): import("react").JSX.Element;
//# sourceMappingURL=ConversationPost.d.ts.map