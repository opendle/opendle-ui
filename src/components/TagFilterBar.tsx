import { ChannelAvatar } from "./ChannelAvatar.js";
import { classes } from "./classes.js";
import {
  tagFilterLabels,
  type TagColors,
  type TagFilterChannel,
  type TagFilterLabels,
  type TagFilterValue,
} from "./calendarLabels.js";
import { SegmentedControl } from "./SegmentedControl.js";
import { TagChip } from "./TagChip.js";

export interface TagFilterBarProps {
  readonly channels: readonly TagFilterChannel[];
  readonly tags: readonly string[];
  /** The colour key, from 1 to 12, of each tag. */
  readonly tagColors?: TagColors;
  readonly value: TagFilterValue;
  readonly onChange: (value: TagFilterValue) => void;
  readonly labels?: TagFilterLabels;
  readonly className?: string;
}

const noColors: TagColors = {};

function toggled(list: readonly string[], item: string): readonly string[] {
  return list.includes(item)
    ? list.filter((entry) => entry !== item)
    : [...list, item];
}

/**
 * Filters for channels and tags, with the AND or OR logic of the tags. A
 * group with no entry does not show. Put it in a `FilterToolbar` with the
 * other filters and the search of the view.
 */
export function TagFilterBar({
  channels,
  className,
  labels = tagFilterLabels,
  onChange,
  tagColors = noColors,
  tags,
  value,
}: TagFilterBarProps) {
  if (channels.length === 0 && tags.length === 0) return null;
  const selectedChannels = new Set(value.channels);
  const selectedTags = new Set(value.tags);
  return (
    <fieldset
      aria-label={labels.filters}
      className={classes("od-tag-filter", className)}
    >
      {channels.length === 0 ? null : (
        <fieldset aria-label={labels.channels} className="od-tag-filter-group">
          <span
            className="od-tag-filter-channels"
            data-filtered={value.channels.length > 0}
          >
            {channels.map((channel) => (
              <button
                aria-label={channel.label}
                aria-pressed={selectedChannels.has(channel.id)}
                className="od-tag-filter-channel"
                key={channel.id}
                onClick={() => {
                  onChange({
                    ...value,
                    channels: toggled(value.channels, channel.id),
                  });
                }}
                title={channel.label}
                type="button"
              >
                <ChannelAvatar
                  name={channel.name ?? channel.label}
                  network={channel.network}
                  size="small"
                  src={channel.avatarUrl}
                />
              </button>
            ))}
          </span>
        </fieldset>
      )}
      {tags.length === 0 ? null : (
        <fieldset aria-label={labels.tags} className="od-tag-filter-group">
          {tags.map((tag) => (
            <TagChip
              color={tagColors[tag]}
              key={tag}
              onPressedChange={() => {
                onChange({ ...value, tags: toggled(value.tags, tag) });
              }}
              pressed={selectedTags.has(tag)}
            >
              #{tag}
            </TagChip>
          ))}
        </fieldset>
      )}
      {tags.length === 0 ? null : (
        <SegmentedControl
          className="od-tag-filter-match"
          label={labels.match}
          onChange={(match) => {
            onChange({ ...value, match });
          }}
          options={[
            { value: "all", label: labels.matchAll },
            { value: "any", label: labels.matchAny },
          ]}
          size="small"
          value={value.match}
        />
      )}
    </fieldset>
  );
}
