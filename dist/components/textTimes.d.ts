/** One part of a text: plain text, or a time in a video. */
export interface TextTime {
    /** The position of the part in the text. */
    readonly start: number;
    readonly text: string;
    /** The seconds from the start of the video. Absent for plain text. */
    readonly seconds?: number;
}
/**
 * Cut a text into plain parts and times in a video. A time after the end of
 * the video is plain text: it is about something else.
 */
export declare function textTimes(text: string, duration?: number | null): readonly TextTime[];
//# sourceMappingURL=textTimes.d.ts.map