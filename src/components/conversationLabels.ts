/** One comment, mention or message of a conversation. */
export interface ConversationMessage {
  readonly id: string;
  /** The nesting level below the post. Zero is a top comment. */
  readonly depth: number;
  readonly authorName: string;
  readonly authorHandle: string;
  /** The public page of the author. With it, the name is a link. */
  readonly authorUrl?: string | null;
  /** The public address of the message on the network. */
  readonly url?: string | null;
  readonly avatarUrl: string | null;
  readonly text: string;
  /** The time, already formatted. */
  readonly when: string;
  /** The ISO 8601 instant. */
  readonly createdAt: string;
  /** The account of the channel wrote it. */
  readonly own: boolean;
  readonly liked: boolean;
  readonly likeCount: number | null;
  readonly state: "new" | "replied" | "ignored";
  readonly canReply: boolean;
  readonly canLike: boolean;
  /** A translation that shows below the text. */
  readonly translation?: ConversationTranslation | null;
}

/** The text of a message in an other language. */
export interface ConversationTranslation {
  readonly text: string;
  /** The BCP 47 tag of the language of the text, for example "fr". */
  readonly language: string;
}

export interface ConversationLabels {
  readonly reply: string;
  readonly send: string;
  readonly like: string;
  readonly ignore: string;
  readonly restore: string;
  readonly emoji: string;
  readonly suggestions: string;
  readonly replyTo: string;
  /** The name of the menu that selects the account of a reply. */
  readonly replyAs: string;
  readonly open: string;
  /** The start of the name of a time in a message, before the time. */
  readonly playFrom: string;
}

export const conversationLabels: ConversationLabels = {
  reply: "Reply",
  send: "Reply",
  like: "Like",
  ignore: "Ignore",
  restore: "Move to the inbox",
  emoji: "Emoji",
  suggestions: "Suggestions",
  replyTo: "Reply to",
  replyAs: "Reply as",
  open: "Open",
  playFrom: "Play from",
};

/** The emoji of the picker, most used first. */
export const conversationEmoji: readonly string[] = [
  "🧡",
  "❤️",
  "🙏",
  "😊",
  "😍",
  "🥹",
  "😂",
  "🤣",
  "😅",
  "😉",
  "😎",
  "🤩",
  "🥰",
  "😘",
  "🤗",
  "🤔",
  "😮",
  "😢",
  "😭",
  "🙌",
  "👏",
  "👍",
  "👌",
  "🤝",
  "💪",
  "✌️",
  "🤘",
  "🎉",
  "✨",
  "🔥",
  "💯",
  "⭐",
  "🎶",
  "🎵",
  "🎸",
  "🎹",
  "🎤",
  "🎧",
  "🥁",
  "🎬",
];
