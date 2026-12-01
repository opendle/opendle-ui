export interface SocialPreviewLabels {
  readonly preview: string;
  readonly noMedia: string;
  /** The posts that follow the first post of a thread. */
  readonly thread: string;
  /** The first comment under the post. */
  readonly comment: string;
}

export const socialPreviewLabels: SocialPreviewLabels = {
  preview: "Preview",
  noMedia: "No media",
  thread: "Thread",
  comment: "First comment",
};
