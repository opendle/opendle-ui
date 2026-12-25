export interface PostDetailMedia {
    /**
     * `embed` is the player of a network on its own site, for example from
     * `postEmbed`.
     */
    readonly type: "image" | "video" | "embed";
    readonly src: string;
    readonly alt?: string;
    /** A still picture for a video or an embedded player. */
    readonly poster?: string | null;
    /** The length of a video, for example "0:38". */
    readonly duration?: string | null;
    /**
     * The width of an embedded player divided by its height. Without it, the
     * player has the proportions of its still picture, or 16:9.
     */
    readonly ratio?: number;
}
export interface PostMediaGalleryProps {
    readonly media: readonly PostDetailMedia[];
    readonly playLabel: string;
}
/** The media of a post, one at a time. A video plays in its place. */
export declare function PostMediaGallery({ media, playLabel }: PostMediaGalleryProps): import("react").JSX.Element | null;
//# sourceMappingURL=PostMediaGallery.d.ts.map