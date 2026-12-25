/** One part of a text: plain text, or a time in a video. */
export interface TextTime {
  /** The position of the part in the text. */
  readonly start: number;
  readonly text: string;
  /** The seconds from the start of the video. Absent for plain text. */
  readonly seconds?: number;
}

/**
 * `0:42`, `12:05` or `1:02:03`. Not a part of a longer number or word, and not
 * a time of the day with `am` or `pm`.
 */
const timePattern =
  /(?<![\w:./])(?:(\d{1,2}):(?=[0-5]\d:))?(\d{1,3}):([0-5]\d)(?![\d:]|[./]\d|\s?[ap]\.?m\b)/giu;

/**
 * Cut a text into plain parts and times in a video. A time after the end of
 * the video is plain text: it is about something else.
 */
export function textTimes(
  text: string,
  duration: number | null = null,
): readonly TextTime[] {
  const parts: TextTime[] = [];
  let end = 0;
  for (const match of text.matchAll(timePattern)) {
    const [time, hours = "0", minutes = "0", rest = "0"] = match;
    const seconds = Number(hours) * 3600 + Number(minutes) * 60 + Number(rest);
    if (duration !== null && seconds > duration) continue;
    if (match.index > end)
      parts.push({ start: end, text: text.slice(end, match.index) });
    parts.push({ start: match.index, text: time, seconds });
    end = match.index + time.length;
  }
  if (end < text.length) parts.push({ start: end, text: text.slice(end) });
  return parts;
}
