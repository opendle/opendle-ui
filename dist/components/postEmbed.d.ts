/** The player of a network for one post. */
export interface PostEmbed {
    /** The address for an `iframe`. The player starts at once. */
    readonly src: string;
    /** The address is always a video. Other posts can have no video. */
    readonly video: boolean;
    /**
     * The width divided by the height, for a player that shows the complete
     * post around the video. Other players take the proportions of the video.
     */
    readonly ratio?: number;
}
/**
 * The embedded player of a public post address, or `null` when the network
 * has none for it. Load it only when the user asks for it: the network then
 * gets the request of the browser.
 */
export declare function postEmbed(address: string | null): PostEmbed | null;
//# sourceMappingURL=postEmbed.d.ts.map