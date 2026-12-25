# OpenDLE UI

OpenDLE UI is the shared React framework and design system for the
[llmrouter](https://github.com/tubededentifrice/llmrouter),
[ontology](https://github.com/tubededentifrice/ontology), and
[xbot](https://github.com/tubededentifrice/xbot) projects.

## Design system

The package has one entry and one style sheet. Import the components from
`@opendle/ui` and import `@opendle/ui/styles.css` one time in the host. The
style sheet contains the tokens (`--od-*`), the self-hosted DM Sans and
Playfair Display fonts, the base rules, and the component rules. It has a
light and a dark theme that follow `prefers-color-scheme`.

| Area                  | Components                                                                                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frame                 | `ApplicationShell`, `NavigationLink`, `NavigationItem`, `AccountMenu`, `PageHeading`, `Section`, `SettingsLayout`, `Card`, `ItemList`, `ItemRow`                                            |
| Controls              | `Button`, `IconButton`, `SegmentedControl`, `Checkbox`, `TagChip`, `FilterChip`, `Tabs`, `TabPanel`, `TextControl`, `AutoGrowTextarea`, `InlineEditableText`                                |
| Overlays and feedback | `Dialog`, `ConfirmationDialog`, `FormDialog`, `Popover`, `ActionMenu`, `InlineAlert`, `Toast`, `useToastQueue`, `useAsyncAction`, `SecretValue`, `SecretRevealDialog`, `SecretRevealPanel`  |
| Identity              | `SessionPage`, `SignInCard`, `ProviderSignInButton`, `PasskeyList`, `ApiTokenList`, `AvatarUpload`, `Avatar`, `AuthorizationConsent`, `McpConnectGuide`, `CodeSnippet`, `WorkspaceLinkGate` |
| Calendar              | `CalendarHeader`, `CalendarBoard`, `TagFilterBar`, `PostDetailDialog`, `calendarPeriod`, `calendarTitle`, `shiftCalendarAnchor`                                                             |
| Filters               | `FilterToolbar`, `CalendarViewTabs`, `TagFilterBar`, `SearchField`                                                                                                                          |
| Marks                 | `Icon`, `NetworkIcon`, `DateTime`, `RelativeTime`, `formatRelativeTime`, `formatAge`                                                                                                        |

`TextareaControl` grows with its text up to `maxHeight` (240 px by default).
Set `maxHeight={null}` to show all lines. With `maxLength`, the field shows
the current count and limit in UTF-16 code units, as the browser counts them.

`ApplicationShell` is a left sidebar with icons. It becomes an icon rail below
1100 px and a bottom bar below 720 px. The host owns routes: give each
`NavigationLink` an `href` and handle the click in the host router.

`SettingsLayout` puts a section navigation beside the open section of a
settings area. The navigation has groups of links, for example `Workspace` and
`Account`; give each item a unique `id` and set `current` to the `id` of the
open section. `onNavigate` receives each link click for the host router.
`title` puts the page heading above the navigation, on the row of the first
section heading, so the section starts at the top of the page. In a
container narrower than 46rem, the navigation becomes one row above the
section that scrolls horizontally and keeps the open link in view.

`PasskeyList`, `ApiTokenList` and `AvatarUpload` own their dialogs, pending
states and error display. The host supplies the data and the asynchronous
actions. Each has a `labels` property with English defaults. With `onRename`,
a double click or the Enter key edits a passkey name in place.

`Avatar` uses a rounded square frame and a solid brand colour for its initial.
`Avatar.shape` sets the frame: `rounded` (default), `circle` or `square`.
`AvatarUpload.disabled` shows the picture with its upload and remove controls
disabled. Use it when the user cannot change the picture.

`AvatarUpload` opens a crop dialog after the user selects a picture. A drag,
a pinch, the wheel, the zoom slider, the arrow keys and the `+` and `-` keys
move and zoom the picture in the frame. Shift and an arrow key move it
farther. The visible part always stays in the picture. Save draws the visible
part on a canvas and gives it to `onUpload`. Set these properties for each
application:

- `shape`: the frame of the preview and of the crop mask.
- `aspectRatio`: the width divided by the height. The default is 1.
- `output`: `width` in pixels (default 256; the height follows the aspect
  ratio), `type` (`image/webp` by default, `image/png` or `image/jpeg`) and
  `quality` (default 0.9). When the browser cannot encode the type, the
  picture is a JPEG.
- `appearance`: `section` (default) is a titled card. `inline` shows the
  picture above its buttons, for a column in a host card. `labels.title` is
  then the accessible name of the group.

`labels` accepts a part of the labels; the other labels keep their English
defaults. `output.width` replaces the removed `pixels` property.

`ApplicationShell` takes a second list (`secondaryNavigation`), for example
the channels. It scrolls in the sidebar and opens from one button of the
bottom bar on a phone. With `onCollapsedChange`, a button next to the product
name collapses the sidebar to icons; the host stores the state. `AccountMenu` is a
menu button with sections of actions and choices. Use `appearance="workspace"`
for a workspace card with an optional `detail` and an explicit accessible
`label`. Its menu opens below the card. Put it in `ApplicationShell.workspace`
to show it above navigation, in the icon rail, and in a top bar on phones.
`AccountMenu.count` shows a badge on the card, for example for open
invitations; `countLabel` adds its text to the accessible name. The badge is
on the corner of the card. `AccountMenuItem.detail` adds a
second line below the label of an item.
`ApplicationShell.actions` puts controls next to the account at the end of
the sidebar, below the account in the icon rail, and next to the workspace in
the top bar on phones. A `Popover` panel of the actions opens beside the
sidebar.

`Popover` is an icon button with an optional `count` badge that opens a
non-modal panel. The panel content mounts when it opens and gets the focus.
Escape, a press outside, a used link, or a move of the focus out of the panel
closes it; Escape returns the focus to the button. In `ApplicationShell.actions`
on a phone, the panel is a full-width sheet below the top bar. `formatAge`
gives a short age such as `5m ago`. `Section.id` makes a section the target of
a fragment link.

`ProviderSignInButton` is a link with the button look that opens the sign-in
address (`href`) of an identity provider (`provider`, now only `google`). It
shows the brand mark of the provider in its brand colours. Put it in
`SignInCard.otherActions`. After a click, it calls `onNavigate`, shows the
loading sign and stops more clicks. When the user comes back with the Back
button from the back-forward cache, the link is usable again.

`PullToRefresh` reloads the page when the user pulls down at the top of it in
an installed web app (`display-mode: standalone` or `fullscreen`), which has no
browser reload control. Render it one time at the root of the host. The pull
does not start in an editable field, in a scrolled container, in an element
whose `touch-action` stops a vertical pan, or when a modal dialog is open. In a
browser tab, it renders nothing.

`watchAppUpdate()` looks for a new deployed build each minute and when the page
becomes visible: it compares the entry files of `/` with the files of the open
page. Call it one time at the start of the host. Nothing reloads while the user
stays on a page. The router of the host calls `loadUpdatedPage(path)` before it
changes to another page, or `loadUpdatedPage()` after `popstate`; when it
returns true, the browser loads the page from the server and the router stops.
`holdAppUpdate()` keeps the current build during a save, an upload or background
music, and returns the function that ends the hold. With the watch on,
`ShellErrorBoundary` reloads a page that failed when a new build is deployed.

`lockMobileZoom()` locks page zoom on touch devices without changing desktop
zoom. It marks the root element with `data-od-zoom-lock="true"` so the style
sheet sets `touch-action: pan-x pan-y` on the document, and it cancels WebKit
`gesturestart` and `gesturechange` events when `(any-pointer: coarse)` matches.
Pair it with `minimum-scale=1.0, maximum-scale=1.0, user-scalable=no` in the
viewport meta element of the host page. It returns a cleanup function.

`ActionMenu` is a "more actions" icon button for one object, for example a
row. Its menu has buttons (`onSelect`) and links (`href`); set
`tone: "danger"` on an action that removes something. Set `checked` on the
items of a choice: the selected item has a check mark, and the menu opens at
it. The arrow keys, Home and
End move in the menu. Escape returns the focus to the button. The menu is fixed
to the window, so a container that hides its overflow does not cut it.

`ChannelList` shows connected accounts: name edited in place, tags
(`TagInput`, with the known tags of `tagSuggestions`), switches, the warning for an ended authorization, connect and
disconnect. Reconnect and disconnect are in the `ActionMenu` of each row; an
ended authorization also shows a Reconnect button. `ChannelItem.reconnectHref`
starts the authorization of that account. `onPasswordReconnect` gives an
account without an authorization address a new app password, and
`ChannelConnectionProvider.onReconnect` reconnects one account of a host flow.
`ChannelItem.actions` adds host actions between reconnect and disconnect.
`disconnectConfirmation` gives the title and the effects in the confirmation.
Set `connectOpen` and `onConnectOpenChange` to control the connect
dialog from the host, for example from a navigation link. The list keeps its
own dialog state when these props are omitted. `readOnly` prevents the dialog
from opening. Set `ChannelItem.connectionLabel` to show a host-owned connection
route beside the handle. It stays visible with an ended authorization and in
read-only lists. Omit it for a connection that needs no route label.
A switch with `disabled` is a function that the connection does not support.
It shows as an unavailable `TagChip`, with `disabledReason` as its title.
`ChannelSwitch.icon` gives a switch an icon, and `description` its help
text on hover. An unavailable switch shows `disabledReason` instead, and a
line across its icon. In a list from 981 px to 1200 px wide, and below
561 px, a switch with an icon shows only the icon; its label stays its
accessible name. The rows share the columns of the list: each switch ID has one column, so the
switches and the actions of all rows align. In a list narrower than 980 px,
the switches go below the account in columns of one width.
`ChannelSwitch.sync` gives the time of the last read of a function (`at`, or
`null` before the first read). The age shows below the switch, with the full
date on hover. With `onSwitchRefresh`, an icon button reads the function now,
also when its switch is off; it spins while the read runs. Set
`canRefresh: false` to block the read button; with `refreshDisabledReason`,
the button stays disabled with that tooltip, and without it the button hides. A
function that the connection does not support, a read-only list and an ended
authorization show no read button. `switchConfirmation` and
`refreshConfirmation` return a confirmation (title, description, confirm label)
to show before a switch change or a read, or `null` to act at once.

`MemberList` shows the members of a group and the invitations to it, in a
`Card`: picture (a mail mark for `invitation`), name (a link with `href` and
`onLinkClick`), email address, a `You` marker, a `StatusPill` state, an extra
`detail` line, the role, and an `ActionMenu` of `actions`. A row with
`roleEditable` has a role select when the host gives `onRoleChange`; the other
rows show the role as text in the same column. `roleConfirmation` returns a
confirmation before a role change, or `null`. The roles and the menus of all
rows align; in a narrow list, the role goes below the name.
`MetricTile` in a `dl.od-metrics` shows a key number with its
change, and with `points` a small chart of the days of the period in the
colour of the change: a smooth line by default, or `chart="bars"` for a value
of each day. A day without a value has no bar. `MetricGrid` puts tiles in
complete rows for each width; a shorter last row fills its width. `CalendarEntry` is one calendar entry for a list outside the board.

`Conversation` shows the comments of a post in thread order with one open
reply box (`ReplyComposer`: suggestions, a textarea that grows, emoji, a
character counter; Enter sends and Shift+Enter adds a line). `replyDraft`
supplies restored draft text (`ReplyComposer` `initialText`) in place of the
default mention prefix, and `onReplyDraftSave` (`ReplyComposer` `onDraftSave`)
fires on blur and before close with the draft text, or `""` when empty or
mention-only. A message with a
`url` shows an open link (`labels.open`) in its header. With `onIgnore`,
a new message has its `Ignore` button next to the send button, and a narrow
box shows only its icon. A message that cannot have a reply box keeps an
ignore icon in its action row. A `translation` of a message shows below its
text, with its `lang`. With two or more `replyAccounts`, the reply box has a
`Reply as` menu with their pictures; the first account is the default, and
`onReply` gets the selected account. The emoji
picker has a search field: each word matches the start of a word of an
emoji, and Enter takes the first. `ConversationPost` shows the `media` of a
post and the first six lines of a long text, with a More button for all of it.
`ConversationLayout` puts a `ConversationPost` above a `Conversation`. In a
scroll area with `container: od-conversation-pane / size` and a width of 760
pixels or more, the post stays in view next to the messages, and its text has
the More button only when the column would scroll. `PostMediaGallery` plays a
video in its place. For a video that the host does not have, `postEmbed` gives
the player of YouTube, TikTok, Instagram, Facebook or X for a post address;
use its `src` in a media of the type `embed`. The network gets no request
before a click on play. With `onPlayFrom`, each time in a message (`0:42`) is a
button; the host calls `playFrom` of the `playerRef` of the post. `canPlayFrom`
says if a media can start at a time: a file always, an embedded player only
with a `startParameter`.
`InboxList` lists messages as links. `StackedBarChart` shows one value for each day, stacked by
series; a series keeps its colour slot when a filter changes the list, and
the series with slot 18 or more (`chartSlots`) become one neutral series.
`variant="area"` draws a level that continues, for example followers, as a
stacked area; a day without a value keeps the last value. The values of the
hovered day list the top of the stack first and mark the series under the
pointer. With `onSelectDays`, the days are selectable and the plot is a
button. A click, a second tap, or Enter or Space selects one day. A drag, or
Shift with the arrow keys, selects a range of days: a band shows the range,
and the tooltip shows the sum of each series over the range (`bar`) or its
change from the first to the last day (`area`). Escape cancels the range.
`onSelectDays` gets `{ from, to }`, the first and the last `YYYY-MM-DD` day.
Without `onSelectDays`, the chart is an image. `ChartLegend` is one
legend for several charts. `TimeSeriesChart` shows lines of values over time on one value axis: each
line has a light wash below it, a `reference` series is a dashed limit with
its label and last value at its right end, and a line breaks at a missing
value or where two times are more than `maxGap` apart. `domain="fit"` fits
the value axis to the values; `max` sets the smallest top. Charts in a stack
share one cursor with `active` and `onActiveChange`; set `timeAxis={false}`
on the upper charts. The chart under the pointer shows the values of the time.
A hidden table gives the last, lowest, and highest value of each series.
`DonutChart` shows the share of each item in a
total: one slice for each item with a value, in the colour of its `slot` (the
same colours as `StackedBarChart`), and a legend with the value and the
percentage of each item. A small share keeps a visible slice and its true
percentage. The centre shows `total` (by default the sum) and `totalLabel`; a
pointer on a slice or a legend row, or the arrow keys on the ring, mark one
item and show its value. The chart fills the height of its container. In a
container narrower than 26rem, the legend goes below the ring. Without a
legend, `--od-donut-size` sets the largest ring. `shape="bar"` shows the
total over one stacked bar and a short legend (an item with an `icon` shows
the icon and its percentage), as high as its content: use it where a ring
leaves empty space, for example on a phone.
`useMediaQuery(query)` tells whether the window matches a media query and
renders again when the answer changes.
`UsageMeter` shows the use of a resource with an optional `limit`, for
example the storage of an account: the total, the limit and the free amount,
one bar with a part for each item in its colour `slot`, and a legend with the
value and an optional `detail` of each item. From 80 % of the limit the meter
shows a warning; at the limit it shows `labels.full`. `formatBytes` writes a
byte count in decimal units, for example `1.5 GB`.
`RankedPostList` shows posts in rank order. Each row is one button
(`onOpen`) with the rank, a picture of the media (or the network mark), the
title, the network, the channel, the relative publication time and the
`metrics`. The metrics align in columns from row to row, and `activeMetric`
marks the value that gives the order. In a narrow list, the metrics go below
the text. `DateRangeControl` and `RecordTable`
complete an analytics view. `RecordTable` has a named, keyboard-focusable
scroll region for wide tables. A `width` on a column gives the table a fixed
layout, so stacked tables with the same columns align; `minimumWidth` sets
the width below which the table scrolls.

`SearchField` is a compact search input with a search icon for a toolbar.
Its `label` is the accessible name and the default placeholder.

`NetworkIcon` always has the network name as its accessible name and its
tooltip. `LoadingIndicator` is the one loading sign; `Button` shows it with
`loading`. With reduced motion it fades and does not turn. `TagChip` takes a
colour key from 1 to 12 (`color`); the twelve pairs of background and text
are tokens (`--od-tag-N-background`, `--od-tag-N-text`) for light and dark.
A toggle `TagChip` with `unavailable` is a function that is not available:
it is disabled, has a flat muted fill and a blocked mark, and keeps its
`title`.
`FilterChip` shows one active filter that is not in the filter row, for
example the days of a link from a chart. Its button (`removeLabel`,
`onRemove`) removes the filter.
`Checkbox` is a native controlled checkbox. With `indeterminate`, it shows
the mixed state, for example for a group in which only some items are
selected. The host gives its label and style.

`Toast` shows above all content, also above an open dialog. `useToastQueue`
holds several toasts, and `ToastStack` shows them one above the other, the
newest nearest the edge of the screen, each in an `output` element (role `status`). A message
shows for `duration` (4 s by default) and an error for `errorDuration` (two
times `duration`); an error has a close button. A pointer or the focus on the
stack stops the time of all its toasts. When a toast comes and `limit`
(default 3) toasts show, the oldest message closes, or the oldest error when
all are errors. The same message with the same tone does not show two times:
its time starts again.
`showToast(message, tone, options)` gives the ID of the toast. With
`options.content`, the toast is a card with that content, and the message only
identifies it. With `options.dismissLabel`, the toast has a close button with
that name; `onDismiss` gets only the presses of a close button.
`ToastStack placement="end"` puts the stack at the bottom end corner, and at
the top of a narrow screen.

```tsx
const { toasts, showToast, dismissToast, pauseToasts } = useToastQueue();
<ToastStack toasts={toasts} onDismiss={dismissToast} onPause={pauseToasts} />;
```

Breaking change: `useToastQueue` returns `toasts`, `showToast`,
`dismissToast(id)` and `pauseToasts(paused)`. The `toast` and `toastProps`
values do not exist.

`CalendarBoard` shows entries in a month view, a week view or a continuous
timeline. One entry can go to several networks and shows one badge for each.
An entry shows its state, its time and the network marks on the first line,
then its title, and a square preview of its media when the host gives one.
`followUps` adds one mark for the comments and one for the like after the
publication, each with its most urgent state. A cancelled one does not show.
In a page header (`PageHeading`, `CalendarHeader`) the text of each control
is on the baseline of the title. The past has thin diagonal lines: the days before today in the month view,
and the time to the present minute in the week view, with a line at the
present. The week view has a time axis of 24 hours; a row is one half hour and grows
with its entries. The timeline opens at the present and asks for earlier or later entries
through `onLoadEarlier` and `onLoadLater`. `TagFilterBar` holds the channel
and tag selection with the AND or OR logic; `emptyTagFilter` starts with OR.
The host owns the data and the requests.

`FilterToolbar` is the one filter row of a list view. `start` takes the tabs
of the view, the children are its filters (for example `TagFilterBar` or a
`SegmentedControl`), `end` takes a `SearchField` in a compact width, and
`actions` takes trailing controls or page actions at the right end. When the
row has no room, the filters, the search and the actions go on a line above
the tabs. A toolbar narrower than 60rem puts each part on its own line; on a
phone the filters scroll on one line.
`CalendarViewTabs` are the month, week and timeline tabs for `start`. Wrap
the `CalendarBoard` in a `TabPanel` with the same `idBase`. `CalendarHeader`
has no view switch. `TagFilterBar` has no `controls` prop: put the other
filters and the search in a `FilterToolbar`.
`Tabs` with `appearance="pills"` show each tab as a pill; the pills go on more
lines and never scroll. `NoResults` shows a magnifier for a search or a filter
without a match; `picture="media"` shows an empty picture frame for an empty
media library.

`InboxList.groups` accepts post cards and their comments in host order. Each
group has `id`, optional `title`, optional `label`, optional `thumbnailUrl`,
and `items`. With `onLoadMore`, a button after the rows of the group asks for
its older messages; `groupMoreLabel` names it. With `onToggle` and `open`, the
post shows and hides its messages, and a closed group keeps the selected
message in view; `count` and `countLabel` give the number of messages. A group without a `title` or `thumbnailUrl` renders its rows
without a post card. The host groups and sorts the data. A `ChannelSwitch`
can have `disabled` and `disabledReason` for an unavailable function.

`NavigationGroup` keeps a parent link and its `nested` links in one frame.
Set `active` for the open group. Each nested `NavigationLink` keeps its own
current-page state. In the bottom bar of a phone, a group of the main
navigation shows its parent link only: show the child destinations in the page.

Set `CalendarBoard.continuousMonth` to scroll through weeks in both
directions. The grid opens at `anchor`. Use a new React key to return to
the same anchor. `onMonthRangeChange(first, last)` gives the inclusive
day keys of the rendered weeks, including the weeks outside the viewport.
Set `--od-calendar-height` to the space available for the board.

Set `CalendarBoard.canMove` and `onMove` to enable drag and drop for future
entries. A month drop keeps the local time. A week drop uses a half-hour
slot. The host decides which entries can move and stores the new ISO time.
The date controls of the host remain available for keyboard and touch use.

Set `CalendarBoard.renderItem(item, context)` to show an entry of the host,
for example a project card, in all views. `context.drag` has the drag
handlers of a movable entry: put `onStart` and `onEnd` on the draggable root
of the card. `context.layout` is `row` in the timeline. Return `undefined` to
show the standard entry.

Set `CalendarBoard.timeZone` to a named IANA zone for day grouping, displayed
times, week slots and drag actions. Omit it to follow the browser. Pass the
same optional zone to `calendarDayKey` and `calendarPeriod` for data requests.
`dateTimeInputValue(instant, timeZone)` gives a local control value.
`dateTimeInputInstant(value, timeZone)` gives an ISO instant, or `null` when
the value is invalid, missing during a clock change, or repeated during a
clock change. An explicit third argument, `earlier` or `later`, selects that
clock-change rule. The default rejects both cases. Keep this conversion
separate from the browser zone when the user selects a named zone.
`timeZoneOptions()` gives the IANA zones for a `SearchableSelect`, UTC first,
with the current UTC offset of each zone. `languageOptions()` gives common
languages as BCP 47 tags, by English name, with the native name as the
description. `languageName()` gives the name of one tag.

`SearchableMultiSelect` adds each choice of a `SearchableSelect` to a list of
removable chips. The search shows only the options that are not selected.

`PostDetailDialog.onReschedule` receives a target ID for a channel, or `null`
for the whole post. A target with `canReschedule` has a time button in its
row; other targets have none. The host supplies its form through
`scheduleEditor`. With `scheduleTargetId`, the form opens in a panel next to
the time button of that target, and Escape or a press outside calls
`onScheduleDismiss`; without it, the form shows above the content. The
heading time is the time of most targets. A target with another time shows
it in its row, and `onResetSchedule` adds a button that gives it the heading
time again. Web addresses in the text are links (`LinkedText`, `textParts`).
Targets with the same text and media share one version tab. Wrap each
part that the host adds in `PostDetailSection`. With `onTagsChange`, the tags
are a `TagInput` that suggests `tagSuggestions`; the host saves each change and
gives the new `tags`. Without it, the tags are read-only. A target `detail`
shows under its state, for example the collaborators of the channel. Target
`actions` are the `IconButton`s of the host before its time button, and
`urlLabel` replaces `Open` in the link to `url`.

`HandleList` shows account handles as `@handle`, in the case that the host
gives, each one time in any case. `profileUrl(network, handle)` gives the
profile address of a handle on Bluesky, Instagram, Threads, TikTok, X and
YouTube, else `null`; `HandleList` makes a link of each handle that has one.
A `CalendarItem` with `collaborators` shows a people mark with the follow-ups;
its title lists the handles.

Post composition parts: `ChannelAvatar` is the round channel picture with the
network badge, in `small`, `default` or `large` size. It is the mark of a
channel in each place that shows a channel: `ChannelChip`, the channel
buttons of `TagFilterBar`, the targets of `PostDetailDialog` and the rows of
`ChannelList` show it, with `avatarUrl` as the picture. A place that shows
networks, not channels, keeps `NetworkIcon`. A `ChannelAvatar` in the icon
of an `ItemRow` replaces the round background. `ChannelChip` is a pill
with the `ChannelAvatar` and the channel name: static text, a button with
`onClick`, or a toggle with `pressed`. `size="small"` makes a compact chip
for a list that only shows channels. `ChannelPicker` is a multiple choice of
channels as `ChannelChip` toggle buttons; `invalid` marks selected
channels with a problem. `groups` adds tag chips above the channels: a click
selects or removes all enabled channels of the group, and `onChange` gets the
group as its second argument. A group shows as chosen when all its enabled
channels are selected, or as its `pressed` value says. `TagInput` shows a fixed
`#` before its text and `addLabel` (default `add tag`) in the empty input; a
typed `#` is removed. With `prefix="@"`, it edits account handles: a fixed
`@` in place of the `#`, a typed `@` is removed, and spaces stay. `max`
limits the tags: a full value hides the input (`max={1}` for one handle).
`details` gives a short text after a known tag in the list, for example the
account name of a handle; a search also matches it. It is a combobox: while the user types, a list shows the
known tags of `suggestions` that match, the tags that start with the text
first, in their colours, and a last option creates the typed tag. ArrowDown
opens the list also with no text. The arrow keys move in the list, Enter adds
the active option or else the typed tag, a comma adds the typed tag, and
Escape closes the list. A typed tag that is a known tag adds the known tag; a
tag that is in the value is not added again. The list shows in the browser
top layer, so a dialog does not cut it. `TagInput.placeholder` does not exist:
use `addLabel`. `CharacterCount` shows a count against an optional
limit; `characterCount()` counts code points. `MediaAttachmentList` shows the
ordered files of a post as square tiles: drag and drop or move buttons
reorder them, each has a remove button, an optional open button and host
`actions`, and an upload shows a `progress` bar. Without `onMove` and
`onRemove`, the list only shows the files. `MediaGridPicker` is a grid
of toggle buttons for a choice of library files, with the place of each
selected file. `SocialPostPreview` shows an approximate post in the layout of
its network: a feed post, an Instagram photo, a pin, a YouTube video or a
vertical video. Its `thread` parts show under the post, joined by a line,
and its `comment` shows as the first comment of the account.
`CalendarBoard.onCreate(day, slot?)` adds a `+` button to each
day that is not past, and a pointer target on each future half hour of the
week view. `CalendarHeader.actions` and `PostDetailDialog.actions` take page
or dialog actions.

`TagChip` supports `disabled` and a native `title` for unavailable actions.
`IconButton.disabledReason` disables the button and gives the reason as its
tooltip and accessible description; the pointer still shows the tooltip.
Unselected tags use a dashed border and 60% opacity for the complete chip,
including its text. `--od-tag-unselected-opacity` controls this value. The
source text colours keep sufficient contrast after the opacity is applied.

Version 0.4.0 is a breaking version:

- The `@opendle/ui/paper` and `@opendle/ui/paper.css` entries do not exist.
- `ApplicationShell` has a new sidebar API. `ApplicationSidebar`,
  `ApplicationTopbar`, `ApplicationNavigation`, `ApplicationNavigationGroup`
  and `MobileNavigation` do not exist.
- `CalendarBoard` has a new API without the hour grid and drag and drop.
- `AccountMenu`, `NavigationItem` and `NavigationLink` have new properties.
- `Button` and form controls have new sizes. Dialog sizes are smaller.
- The style sheet has base rules: `box-sizing`, zero margins for headings and
  paragraphs, and inherited fonts for controls.

`src/components/iconData.ts` is generated from lucide (ISC) and simple-icons
(CC0-1.0). The fonts in `styles/fonts/` use the SIL Open Font License 1.1; the
license texts are next to them.

## Scope

This repository owns shared design tokens, accessible React primitives,
composition patterns, and frontend quality tools. Host applications own
product behavior, routing, data access, and service integration.

The package starts as `@opendle/ui`. Add a shared primitive here when it could
be reused by another host project. Do not wait for a second caller. Keep the
public API small and test the user-visible behavior.

The package includes accessible primitives and composition components such as
application shells, grouped navigation, buttons, icon buttons, cards, page
headings, context items, statistic cards, route steps, workspace and account
selectors, navigation items, panels, attention rows, health bars, review-plan
cards, agent sidebars, calendar boards, status indicators, and error
boundaries. `DataTable` supplies a host-controlled, bounded table with
responsive phone cards, sorting, selection, details, safe row actions, and
incremental loading. `EditableTable` builds controlled read, edit, create,
validation, save, delete, and scoped reorder behavior on `DataTable`. Host
apps keep drafts, records, API calls, permissions, and product copy outside
the package. `Dialog` supplies a controlled native modal with focus return,
fixed framing, local body scrolling, three desktop sizes, and a full phone
sheet. `ConfirmationDialog` composes it for an optional exact impact-statement
check. The statement shows inline in a box with a `CopyButton`, and it is the
placeholder of the input. Enter in the input confirms only when the typed text
agrees. Without a statement, the first focus is on Cancel, so Enter cancels;
`confirmOnEnter` moves it to the confirm button for a safe action.
`irreversible` adds the "This cannot be undone." line in the danger color.
Host apps keep the target, effect, impact text, and mutation behavior.
`FormDialog` composes `Dialog` for a form with Cancel, a submit button with a
pending state, and an inline error alert. Its default `size` is `narrow` and
its default `submitVariant` is `primary`; pass `size` for a wider form or
`submitVariant` for a danger or secondary submit action. `useAsyncAction`
tracks `pending` and `failure` for one asynchronous action, or forwards each
failure message to an optional `onError` callback.
`MediaLightbox` previews one host-owned image, video or PDF. The source is a
blob URL or a same-origin path that starts with `/`; remote URLs are refused.
A video plays with its controls and an optional `poster`. `details` shows
short facts below the title. With `onPrevious` and `onNext`, buttons on the
media and the left and right arrow keys move between items. Escape closes the
preview. On a phone, the preview fills the screen. `aside` (with
`asideLabel`) is a side rail beside the media and below it on a narrow
screen, for example the inputs of the item. `footer` holds actions below the
media, and `composer` holds a comment box below the actions. `stageOverlay`
covers exactly the visible picture of an image or a video, without the
letterbox, for example a layer that draws a region. `videoRef` gives the
video element, for example to read its time. The host owns media-type
policy, loading, URL revocation, and error handling. Host apps keep
their navigation, routes, product copy, mock data, and service behavior here.

`MarkdownView` shows Markdown text with no dependency: headings, paragraphs,
nested lists, quotes, fenced code, rules, tables (with column alignment),
inline `<br>` / `<br />` line breaks, links (inline, reference, angle-bracket
autolinks, and bare URLs), bold, italic, strikethrough, and inline code,
including nested inline formatting. It renders no other raw HTML. A link must
use `http`, `https`, a root path (not protocol-relative `//`), or a fragment;
other links show as text. `className` adds a host class to the `od-markdown`
root.

Use `PanelHeader` for a card title, description, and related actions. Use
`PanelBody` for padded content with consistent spacing. `SummaryFacts` shows
label-value pairs in a responsive description list. Supply one unique label
per item. Long values wrap, and narrow containers stack the facts.

Use `ActionButton` for an action with an icon and a short `label`. Both props
are required. Supply a decorative icon without interactive children. The
button fills its assigned width and measures its available content width. It
shows icon and text, then
text only, then icon only. It measures again when its size, label, icon, or
font changes. The accessible name and native title retain the full label.
Native button properties, form submission, disabled state, and a native button
ref remain available. Use the native fieldset `ActionButtonGroup` for equal-width
actions that fill one row. It accepts an accessible name and a group disabled
state. Buttons keep a `2.75rem` minimum target. If even the icon targets
cannot fit, the row scrolls locally. `ReviewPlanCard` uses these components
for review, edit, refusal, and restore actions.

Use `SessionPage` and `SignInCard` for an external identity sign-in page.
`SignInCard` owns one pending action, prevents duplicate starts, announces
failures with an alert, and enables retry after failure. It keeps the action
disabled after success while the browser leaves the page. Hosts supply copy,
`onSignIn`, error mapping, URL validation, and navigation. Authentication,
authorization, and provider policy stay in the host. Put other ways to sign
in, for example a password button, in `otherActions`. They show below the main
action.

Use `Button variant="link"` for a text link that does an action in a
sentence, for example "New here? Create an account". It keeps the size of the
text around it and shows an underline on hover.

Pass decorative brand artwork to `SessionPage.artwork` for a split sign-in
page with a full-width action and taller fields. A short session form shows no
requirement marks, because each field is required. The artwork stays outside the
accessible content and hides at widths of 760 px or less. Pages without
artwork keep the centered layout. Hosts own the artwork and product copy.

DataTable cards stack each label above its value when the table container is
`22rem` wide or less. The title then uses its own row above selection and detail
controls. This layout gives narrow cards the full content width at enlarged
text sizes. Wider cards keep labels beside values. Long labels can wrap.
Column alignment still applies inside each value region.
`StatusPill` wraps long labels inside its available width. It keeps equal
inline padding and a visible status dot when text wraps.

Graph applications can compose `GraphWorkspace`, `GraphToolbar`,
`GraphViewport`, `GraphNode`, `GraphEdges`, `GraphEdge`, `GraphInspector`, and
`GraphEmptyState`. `PageSurface` gives pages one responsive gutter or one
edge-to-edge mode. A controlled `GraphViewport` pans with the wheel by default.
Set `wheelBehavior="zoom"` to zoom at the pointer with the wheel (Shift+wheel
pans), and `doubleClickZoom` to zoom in with a double click (Shift zooms out).
`GraphViewportControls` with `variant="compact"` shows icon buttons with
tooltips and, with `zoomLevel` and `onZoomReset`, a zoom readout that resets
the zoom. `CardGraph` uses wheel zoom, double-click zoom, and a compact zoom
dock. Its cards snap to the 24 px dot grid, and a card drag does not move the
view. Set `layout="focus"` with `focusNodeIds` to put the first focus card in
the center column, link sources to its left, and link targets to its right.
Each card sits level with the rows that it links to, so that links do not
cross. Set `hiddenLinks` on a node and `onNodeExpand` on the graph to show a
handle with the count of hidden links on each side of the card. Set
`onNodeDoubleClick` to replace the double-click zoom on a card. Cmd or
Ctrl+click adds a card to the selection or removes it, and Shift+drag on the
background draws a frame that selects the cards it touches (add Cmd or Ctrl to
keep the current selection). The selection then has the `nodes` kind, and a
drag on one of its cards moves all of them. Cmd or Ctrl+A selects all cards,
Escape clears the selection, and Delete or Backspace calls `onNodesDelete` with
the selected cards. When the set of nodes changes, the cards move to their new places and the view fits them
again. `GraphViewport` can center an intrinsic tree canvas while
free-position canvases keep start alignment. `GraphInspector` manages initial
focus, Escape close, and focus return to the exact opening control. Its host
width selects a split panel, a non-modal overlay, or a modal bottom sheet.
Close and Escape request the host's `onClose` behavior. The host can keep the
inspector mounted during a pending write or a discard confirmation. The shared
component keeps its modal state and focus until the host removes it. Removal
uses the current return-focus reference or a connected graph fallback.
Set `closeDisabled` to `true` to disable Close and block shared close requests
from Close, Escape, and native cancel events. The default is `false`. The host's
`onCancel` handler still receives cancel events and can prevent them. A change
to `closeDisabled` keeps the same inspector and form values. Set it back to
`false` to restore normal close behavior. The host owns the pending state and
disables its other fields and actions.
If another native modal is open above the inspector, a layout change keeps
that modal in control. The inspector retains its DOM, values, and scroll
position. Its native modal state changes after the foreground modal closes or
is removed. A resize or text-size change must not cover a confirmation or
move its focus.
If the focused control becomes disabled in a modal sheet, focus moves to the
inspector heading. Focus stays on an enabled control.
While Close is disabled, Escape is stopped before native dialog cancellation.
`GraphInspectorProps.onClose` is required. The heading always receives initial
focus; the removed `initialFocusRef` prop has no replacement. Use
`GraphWorkspace` or `RelationshipGraph` as the inspector host. The old unhosted
phone layout is removed. Hosts cannot set an inspector width or mode.
These are breaking API changes; all three host applications use the strict
contract. HTML and SVG return-focus references remain supported.

`GraphInspectorFacts`, `GraphInspectorFact`, `GraphInspectorSection`,
`GraphInspectorRows`, `GraphInspectorRow`, and `GraphInspectorNotice` supply
the compact semantic content structure. A host can change the inspector
activation key or supply a return-focus ref when the selected record changes
while the inspector stays mounted. `GraphControlElement` accepts native HTML
and SVG controls. `GraphWorkspace.selectedControlRef` uses that type to keep
the selected control visible beside an overlay. `GraphInspector.returnFocusRef`
uses the same type to return focus to the exact opener. Keep these references
separate when inspector navigation changes selection. Update the opener only
for an external open action. `GraphNode.ref` supplies its `HTMLButtonElement`;
`GraphEdge.ref` supplies its `SVGGElement`. Use callback refs to update the
selected-control reference during the DOM commit, before layout effects run.
Existing HTML-only references remain valid. The
`layoutTree`, `layoutLayeredDirectedGraph`, and
`treeEdgePath` helpers give host apps stable tree and multiple-parent graph
layouts without a graph-library dependency. Layouts run from top to bottom by
default. A host can request a left-to-right layout. The layered layout treats
items with no known parent as roots and rejects duplicate identifiers and
cycles. Host apps still own graph data, selection, editing, drag behavior, and
persistence.

Set `PageSurface.edgeToEdge` to `true` to give a graph the complete page width.
`GraphWorkspace`, `GraphToolbar`, and `RelationshipGraph` read the nearest
page mode. Each control row receives one shared responsive gutter. Its
physical left and right padding uses the larger of `--od-page-gutter` and
that side's safe area. The graph viewport has no page gutter. A nested
`PageSurface` with a false or omitted mode restores the normal page geometry.

Set `GraphWorkspace.fullPage` or `RelationshipGraph.fullPage` to `true` when
the host supplies a definite page height. The host calculates that height
from its dynamic viewport and persistent navigation. In edge mode, control
rows use their rendered height and the graph viewport receives the remaining
height. Large graph content scrolls in that viewport. Split inspectors use
one `21rem` column; overlays and sheets keep their independent shared insets.
Omit `fullPage` for a standalone graph with the existing bounded height.

An overlay inspector starts at the larger of `4.75rem` and the rendered end
of its graph toolbar or standalone search plus `0.875rem`. The shared package
updates this position when controls wrap or change size. Controls stay visible;
the inspector uses less height. Hosts do not supply an offset.

Text-only inspector details receive a Tab stop when they need local scrolling.
Details with a visible keyboard control keep their existing Tab order. When
the extra stop is no longer needed, it leaves the Tab order without moving
current focus. Overlay relationship boards and native graph canvases keep
enough trailing scroll space to move the selected control beside the inspector.
Native canvases keep their width. Without an overlay, centered canvases keep
their normal centering. Controlled pan-and-zoom canvases do not receive this
native scroll space.

The inspector keeps its header fixed when the natural header and footer leave
room for the content padding and one `2.75rem` control. If they do not fit,
the title, eyebrow, icon, and details scroll together. Close and footer actions
stay fixed. The default layout returns when it fits again. This shared rule
applies in all modes and keeps the same content, field values, focus, and
visible details position within the new scroll bounds. Hosts do not select
the scroll behavior.

`GraphNodeAction` places a labelled action beside a node inside the graph
canvas. Set `variant="text"` for visible text supplied as children. The default
`icon` variant keeps the compact circular shape. Text actions wrap long labels
within `20rem` and retain the minimum `2.75rem` target size. Both variants keep
their screen size when the host supplies the current `viewportZoom`. The host
supplies position, accessible name, action, and roving focus handlers. Use the
same host-controlled tab stop as the graph nodes.
The host owns selection, parent context, form state, and activation policy.

`RelationshipGraph` gives host applications one responsive three-column
relationship surface. Hosts name the columns and nodes, supply relationships,
compose contextual header actions and an optional inspector, and own all
record types and actions. The component supplies route search, decorative
connectors, persistent selection, route emphasis, unrelated-item dimming, and
the one-tab-stop arrow-key interaction. A column can contain peer nodes or
labelled compound groups. Each compound group keeps its header content and
nested row controls in one semantic group. Relationships can use a nested row
as an exact endpoint, and one row can connect to several controls in the next
column. Search keeps a matching group, its applicable rows, and connected
context. The component stacks its columns and keeps each group intact on a
phone. It keeps dense content in a labelled local viewport.
Set `RelationshipGraphGroup.headerActionable` to `false` when a group header
only names its nested rows. The group stays in search results and keeps its
state and content. It is not a relationship endpoint, selection target, or
keyboard target. Set `RelationshipGraphColumn.partialResult` to a labelled,
host-supplied action when a column has more results to load. A partial
no-result search focuses the first such action in column order. Use
`partialNoResultsTitle` and `partialNoResultsDescription` for the partial
search message. A complete no-result search focuses the clear-search action.
Column headers and supplied actions stay available when the graph is empty or
a search has no results. The optional selected-node inspector stays mounted
only while its selected node remains in the current graph. A host must clear
its inspector state when the selection change callback reports that the node
is unavailable. A host can supply one auxiliary inspector for a create form or
other action that does not have a selected node. It must not supply this
inspector together with an active selected-node inspector.
Supply `toolbar` when the graph must put host context and actions around its
search. `RelationshipGraph` keeps search in the center slot of the shared
`GraphToolbar`; `leading` and `actions` stay host-owned. Omit `toolbar` to keep
the standalone search surface.

`OperationPlayground` gives host applications one controlled, provider-neutral
surface for model, embedding, image, video, and audio operations. It supports
selectable and fixed-target modes. A fixed target identifies one assignment or
one exact provider-model and declares the exact control list for each supported
operation. It can stay visible when it becomes unavailable. The component
shows output, the selected route, latency, usage, cost, and corrective errors.
The host owns all API
calls, credentials, authorization, data access, routing, product copy, state,
and mutations.

Ontology clients can compose `ExplorerWorkspace`, `BoundedDataExplorer`,
`SavedViewCanvas`, `ChangeTimeline`, `OntologyInheritanceTree`,
`MetadataBagList`, `OntologyLabelList`, `ManagedFileList`, and
`ExplorerState`. These components accept bounded current records, canvas
positions, type relationships, metadata bags, labels, and file metadata. They
do not load data, store credentials, make authorization decisions, accept
executable queries, or own host routes. Host applications keep service keys in
their backends and supply current authorized data and controlled actions.

## Bounded panel content

`PanelContent` gives a `Panel` one labelled body with local scrolling. Its
maximum height is the smaller of `65dvh` and `48rem`. Short content keeps its
natural height. Long text can break within the body; wide content scrolls
locally. Existing `Panel` callers keep their natural height.

```tsx
<Panel>
  <PanelHeader
    title="Record details"
    actions={<Button onClick={close}>Close</Button>}
  />
  <PanelContent aria-label="Record content">{content}</PanelContent>
</Panel>
```

Supply `aria-label` or `aria-labelledby`. The named section supplies a region
with `tabIndex={0}` for native keyboard scrolling. Native section attributes, events,
and a ref pass through. Hosts can set `tabIndex` when they manage the Tab order.
Child controls keep native keyboard behavior. The body does not move focus or
handle Escape. The host owns initial focus, close actions, and focus return.

Keep the heading and close action outside `PanelContent`. Put the complete
long body inside it. Avoid another bounded scroll region around its children;
use wrapping for preformatted text when the content permits it. The host owns
content layout and padding. Do not add this body inside a component that
already supplies local body scrolling, such as `Dialog` or `GraphInspector`.

## Phone navigation

Place `SkipLink` before application navigation in DOM order. Supply `href`
and a text `label`. The native link appears on focus and takes no layout
space. Give its target `tabIndex={-1}` so activation moves keyboard focus.
Normal anchor attributes and event handlers pass through to the link.

```tsx
<SkipLink href="#page-heading" label="Skip to content" />
// Place this heading inside the page's main region.
<h1 id="page-heading" tabIndex={-1}>Page title</h1>
```

The default link uses browser fragment navigation. A host that must keep the
URL unchanged can supply `onClick`, call `event.preventDefault()`, and focus
its own target. The host must check modifier keys and the mouse button before
it cancels native navigation. `SkipLink` does not select a route or target.

`ApplicationShell` renders its own skip link to the main region. On a phone,
the sidebar is a fixed bottom bar; the style sheet keeps a focused control
above it with `scroll-padding-bottom`.

If a focused Dialog control is disabled or removed during a pending action,
focus moves to an enabled control in that dialog, or to the dialog itself when
no enabled control remains. A nested dialog keeps its own focus.

`Dialog.restoreFocusOnClose` defaults to `true`. Set it to `false` only when
the host takes focus after a route change. Close the dialog before the host
moves focus. Existing `Dialog`
and `ConfirmationDialog` callers keep the default focus-return behavior.

`RelationshipGraph.compact` selects small nested rows, quiet icon actions, and
a toolbar with the graph background. `RelationshipGraphNode.tags` accepts
labels with optional descriptions shown as information tooltips. Set
`filterToSelection` to hide unrelated items outside the selected column and
place its selected card first. Search covers the full graph and preserves the
selection. Typing and clearing keep focus in the search input. `Show all`
requests a null selection; the host keeps its normal unsaved-change guard.

`RelationshipGraphNode.inlineDetail` places secondary text beside the node name.
Tags align to the right of that line and wrap when needed. Optional `actions`
render beside the selection control as independent buttons. Hosts supply their
labels and Tab order. A host can omit `onNodeActivate` for selection-only card
clicks and open the shared `Dialog` from an explicit edit action. The `edit`
icon is available through `Icon`. `Icon` also has `download`, `cpu` (a
GPU or processor), `film`, `cube` (a 3D model), `maximize` (full
screen), and `minimize` (leave full screen) icons. The media icons are
`play`, `pause`, `skip-back`, `skip-forward`, `volume`, `volume-mute`, and
`waveform` (audio). A host can fill `play` and `pause` with CSS
`fill: currentColor`. `eye` and `eye-off` show and hide, and `grip`
(six dots) marks a drag handle.

Background pointer actions clear the graph selection. Node controls, fields,
links, and actions keep their own behavior. Controlled graphs receive
`onSelectionChange(null)`; uncontrolled graphs clear their internal selection.
`RelationshipGraphGroup.relatedRows` adds a labelled section after the route
rows. Supply `relatedRowsLabel` when this section is present. A related row can
set `pathSourceId` to a source group in its column. Selection, search, and
keyboard navigation then follow that group's route without more connectors.

`CapabilityTag` supplies a compact label with one host-selected tone. Set
`direction` to `input` or `output` to place a direction icon before or after
the label. The complete direction remains in the accessible name. Set
`onClick` and `pressed` for a filter button. Graph node tags accept the same
properties and keep these buttons separate from node selection. Hosts own
capability meaning, tone mapping, and filtering. The `close` icon is available
for a clear-filter action.

`onError` on `AvatarUpload`, `PasskeyList`, `ApiTokenList`, `ChannelList`,
`Conversation`, `ReplyComposer` and `PostDetailDialog` gives each failure
message to the host, for example for a toast. With it, the component shows no
failure of its own. Without it, the component shows the failure in place.

`ApiTokenList.onRename` enables in-place token name editing. Supply
`permissions` to show the role choices in the creation dialog and next to
each item with a `role`. The host supplies the default, the allowed choices
and the save callback. The creation callback receives the selected role as
its second argument. Use `roleDetail` to show a limit on the assigned role.
Without `onCreate`, the list has no create button, for example for the
OAuth access of agents. Without `onRevoke`, the rows have no revoke button,
for example for a role that cannot revoke. `itemIcon` changes the key icon of the rows,
`ApiTokenItem.lastUsedAt` shows the age of the last use (`null` shows
`labels.neverUsed`), and `loading` shows a loading sign in place of the rows.

## Workspace links

A link that an app sends (an alert, a push message, an email) names the
workspace of its target in the `workspace` query parameter. The backend adds
it with `opendle.workspace_links.workspace_link` of opendle-lib, and
`workspaceLink(path, workspaceId)` does the same in the browser: the
parameter goes after the other parameters and before the `#fragment`, and a
link that has one stays as it is.

Put `WorkspaceLinkGate` around the signed-in app. Give it the
`currentWorkspaceId`, the `workspaceIds` of the user, and an async
`select(workspaceId)` that makes a workspace current. When the address names
a workspace of the user that is not current, the gate calls `select` and
waits; then it removes the parameter with `history.replaceState`, keeps the
path, the other parameters and the hash, and shows its children. For a
workspace of another user, it shows a no-access page with one button that
continues in the current workspace. A host router can give its own
`location` and `replace`. `title`, `failedTitle`, `continueLabel`,
`loadingLabel`, and `loading` change the text and the loading state.

`saveReturnPage()` keeps the path and query of the page in session storage
before the browser leaves for an external sign-in.
`restoreReturnPage()` opens that page again after the return with
`history.replaceState`, keeps the hash of the return address, and forgets
it. It opens only a local path. Both take an optional storage key.

## Agent connection

`McpConnectGuide` helps a user connect an agent to a remote MCP server. It
shows the server URL with a copy button, a tab for each client (Claude, Claude
Code, Codex, ChatGPT, Antigravity, Cursor, VS Code and a generic client), and
the steps of the selected client. OAuth sign-in comes first. A client that can
send an API token also has an `API token` choice. The host gives
`serverUrl`, `serverName` (the key in commands and files), `productName` and
optionally `apiToken`: a new token that the code then contains. The component
does not store it. `mcpClientGuides` returns the same steps as data.

`CodeSnippet` shows code to copy. `shell` adds a `$` prompt that the copy
omits; a command wraps, and other code keeps its lines and scrolls.
`caption` names the code, for example a file path.

`AuthorizationConsent` is the OAuth consent card for a `SessionPage`: the
initial of the client, the host mark, the title, the host of the return
address, the access choices of the host (`children`), then Approve and Deny
with their pending states. The client chooses its name, so the card shows the
name as text and an initial only.

`ProviderIcon` has the marks of Claude, Claude Code, OpenAI, Cursor, Visual
Studio Code and the Model Context Protocol, from simple-icons. `Icon` has a
`bot` icon for agents.

## Forms and input

`FormField`, `FieldHelp`, and `FieldError` connect a label, help text, an error,
and one control. `FormSection`, `FormActions`, and
`AdvancedFieldsDisclosure` supply responsive form structure. The host owns the
form state, validation rules, submission, and product text.

`StepperControl` is a labelled whole-number field with minus and plus buttons
for a small count. The value stays between `min` and `max`, and the button at
a range end is disabled. The arrow keys of the field also change the value.

Use `Dialog appearance="form"` for editing. It uses a compact header, a calm
body surface, clear field labels, and a fixed footer. Put the main save button
in `Dialog.actions` and connect it to the form with its native `form` attribute.
`FormGrid` pairs short fields and wraps them based on available width.
`FormControls disabled` locks a complete group with a native fieldset during a
write. It adds no visible frame or section heading.
`FormSection variant="plain"` groups fields without another box.
`FormActions.secondaryActions` separates secondary and delete actions from
Cancel and Save. Keep detailed record facts in `AdvancedFieldsDisclosure` so
the fields are visible first. Set `data-dialog-initial-focus` on the first
editable field when the dialog opens.
`Dialog.headerActions` puts context actions beside Close in the fixed header.
`Dialog appearance="bare"` shows only the children, with no header, close
button or footer. The title stays the accessible name.

`QuickSwitcher` is a centred search dialog that jumps to a record. The input
has the focus when it opens. Enter in the input calls `onSearch` and keeps the
focus there; the arrow keys move between the input and the result links in a
loop; a typed letter on a result goes back to the input; Escape closes it. With
`searchDelay`, a pause in typing also calls `onSearch`, but not again for the
same words. `layout="columns"` puts the sections side by side, and Left and
Right move between them; a narrow screen stacks them. A section with
`emptyLabel` shows that label when it is empty and another section has
results. A narrow screen shows the dialog as a full-screen sheet with a close
button. The host supplies the sections (for example recent items before a
search), runs the search, and handles `onSelect`. `useQuickSwitcherShortcut` calls a
function for Ctrl+K or Command+K anywhere in the page.

Use `CheckboxChipGroup label="Requirements"` with
`CheckboxControl appearance="chip"` for compact wrapping choices. Each choice
keeps a native checkbox, its field label, keyboard focus, and validation state.
Set `disabled` on the group to lock all choices during a write.
`FormActions layout="wrap"` keeps short context actions in a wrapping row on
all screen sizes. Its buttons keep their natural width.

`OrderedChoiceList` edits a compact ordered selection. The host supplies stable
item IDs, labels, optional inline details, and searchable options. Selecting
an unused enabled option adds it immediately. Existing choices are omitted
from the add menu; loaded repeat values remain editable through distinct IDs.
The add control is disabled at `maxItems`, when no enabled unused option
remains, or when the complete editor is disabled. Up and down icon buttons,
arrow keys on the reorder handle, and dragging change the order. The host
receives the complete ID order through `onReorder`. Removal moves focus to the
next item, the previous item, or the add control when the list is empty.
The component announces additions, removals, and new positions. The host owns
the selected items, persistence, validation, and product text.
The handle uses `useSortableList`, so a drag shows the same live preview as
other sortable lists, also inside native modal dialogs. Escape cancels an
active drag.

`useSortableList({ ids, onReorder, label, disabled, keys })` reorders a
vertical list by drag and by keyboard. Spread `item(id)` on each item element
and `handle(id)` on the element that starts a drag: a handle button or a
complete row button. Render `status` one time next to the list: it holds the
hidden key instructions that each handle refers to and the polite live
region. While a drag is active, the dragged item follows the pointer and the
items between its source and its slot slide by its height, so the gap shows
the slot. The items can have different heights. A drop calls
`onReorder(ids, move)` one time with the complete new order and clears all
transforms in the same render, so the host updates its list in the same
event. A drop at the start slot calls nothing.

- A mouse drag starts after 4 px. A touch or pen drag starts after a 250 ms
  press that moves less than 8 px, so a swipe still scrolls the list. A
  handle with `touch-action: none` starts a touch drag after 4 px, as a
  mouse does. An active touch drag stops the page scroll.
- The click that follows a drag does not reach the handle; a click without a
  drag works.
- Near the top or bottom 48 px of the nearest scroll container (or of the
  window), the pointer scrolls it, faster near the edge.
- On a handle, the up and down arrow keys (`keys: "alt-arrows"`: Alt with
  the arrow keys) move the item by one, keep the focus on its handle, and
  announce the new position. `aria-keyshortcuts` names the keys.
- Escape, a cancelled pointer, `disabled`, a change of the `ids` content, and
  an unmount cancel a drag. A render with an equal `ids` list keeps it.
- The items do not slide when the user prefers reduced motion.

`item(id).style` and `item(id)["data-sort"]` are set only during a drag:
`dragging` on the dragged item (with `position: relative` and a `z-index`)
and `shifting` on the items that slide. The style sheet gives
`[data-sort="dragging"]` a shadow and the `grabbing` cursor; a host can
replace them. `activeId` is the ID of the dragged item.

`SearchableSelect` supplies a controlled, filterable combobox. Each option has
a stable value and label. An option can also have a description, search text,
or a disabled state. The component supports arrow keys, Home, End, Enter, and
Escape. The host owns the current value and receives each committed option.
Its option list uses a native popover in the browser top layer. It follows the
input and opens above it when the space below is too small. Modal body and
footer bounds do not clip the options or gain extra scroll height. Focus stays
on the search field after a pointer selection. Escape closes the options first.

`InlineAlert` supplies a compact message for one form or action.
`SecretRevealDialog` shows a credential one time. Mount it with the secret,
its label and a title, then clear the secret in `onClose`. The dialog focuses
**Copy** first and closes through the save confirmation. Give it a
`returnFocusRef` when it replaces another dialog. `SecretRevealPanel` supplies
copy controls for a credential in a page. `FileDropZone` sends selected or dropped files to the
host. Its `actions` go next to the browse label, in the same size; a click in
the remaining zone opens the file choice. The host must check file type, size, and authorization. `DateTime`
supplies a valid `time` element, locale formatting, and a safe fallback for an
invalid value. `RelativeTime` shows an instant relative to now in one or two
units, for example `in 13 minutes`, `1 day, 12 hours ago` or `in 4 months`,
and changes each minute. The second unit shows only while the first is below 3. The title gives the full date. `unitStyle="narrow"` gives a compact form
such as `in 1d 12h`. `CalendarEntry.relative` and `CalendarEntry.unitStyle` use
it for a list of posts, with the date and time in the title of the entry.

```tsx
<FormSection legend="Provider" columns={2}>
  <FormField
    label="Display name"
    help="Use a name that administrators can identify."
    requirement="required"
  >
    <input name="display_name" required />
  </FormField>
  <SearchableSelect
    label="Model"
    name="model"
    options={models}
    value={model}
    onChange={(value) => setModel(value)}
    required
  />
</FormSection>
```

`RadioGroup` shows a static single-choice list with complete wrapping labels.
Supply `label`, ordered `options` with unique string values and labels,
`value`, and `onChange(value)`. An option can be disabled. An option
`description` is a short second line below its label that also describes the
radio, for example what a role can do. The host owns state,
validation, and all copy. A value without a current option leaves all radios
unchecked. Use an explicit empty-value option when a filter has an all-values
choice.

```tsx
<RadioGroup
  label="Report scope"
  name="scope"
  options={scopeOptions}
  value={scope}
  onChange={setScope}
  help="Choose one scope."
  error={scopeError}
/>
```

At narrow widths, the radio is above its label so the complete row width is
available for words.

The native fieldset has a visible legend. Help and error text are associated
with the group and each radio. An error marks the fieldset as invalid.
Native fieldset attributes, events, and `ref`
pass through. `name` and `form` apply to each input. Use a distinct, non-empty
name for each independent group in a form. When omitted, the name is unique
and stable for that mounted group. Native form data contains the selected
enabled value under that name. A disabled group retains its displayed value.
Tab and Shift+Tab enter and leave the native group. Arrow keys move selection
and skip disabled options. Space selects a focused option. Label clicks also
select. Option IDs and nodes remain stable across controlled updates and
reordering. Groups with up to six choices use their natural height. Longer
lists scroll locally within the smaller of `50dvh` and `24rem`. The control
has no search, loading, or disclosure behavior. Hosts can place it inside
`AdvancedFieldsDisclosure`. On focus, the complete choice scrolls into view.
The row uses the existing measured phone-navigation space. A label taller
than its viewport remains available through native scrolling.

`CompactCheckboxGroup` groups controlled checkboxes in a semantic fieldset.
Its native disclosure starts closed and shows `Label (0 selected)`. Supply
`label`, ordered `options` with unique string values and human labels,
`value`, and `onChange`. The callback returns selected values in option order.
Each option can be disabled. Selected disabled options keep their checked
state and remain in the callback value. Values without a current option are
excluded from the count and the next callback. Keep option values unique.

```tsx
<CompactCheckboxGroup
  label="Visible fields"
  name="fields"
  options={fieldOptions}
  value={visibleFields}
  onChange={setVisibleFields}
/>
```

Closing the group keeps its controls mounted and its values intact. Enter or
Space toggles the summary. Tab follows option order. Escape closes the group,
returns focus to its summary, and does not close an enclosing surface. Long
lists scroll locally. The summary and labels wrap on a phone and with larger
text. Supply `summary(count)` for different summary text; keep it noninteractive
and include the label and selected count.

Native fieldset attributes, events, and `ref` pass through. `name` applies to
the checkboxes. `form` also applies to each checkbox for an external form.
Native form data uses option order even when the group is closed. As with
native checkboxes, disabled options are omitted from form data. A disabled
fieldset prevents selection but still permits inspection of the disclosure.
Hosts own selection limits, disabled states, validation, and announcements.
At a host limit, disable only unselected options so selected choices remain
available to clear. This component adds no product selection limit.

The `designTokens` object maps `color.limeStrong`, `color.coralStrong`,
`color.amberStrong`, and `space.pageGutter` to the matching CSS custom
properties.

`ServiceAssignmentGraph` and its private keyboard helper were removed. A
search of the sibling repositories found no production consumer. Use
`RelationshipGraph` for a shared relationship view. Keep a product-specific
configuration graph in its host. This removal is the breaking change in
OpenDLE UI 0.2.0.

Legacy typography stays on Aptos for body text, Aptos Display for headings,
and Aptos Mono with system fallbacks for technical text.

The three host applications use the `main` branch of this Git repository. This
keeps all apps on the current shared package without release coordination or
package version updates. The Git dependency is an intentional exception to
host dependency age and exact-version checks. Keep the built `dist/` files in
Git because host installs can use `npm ci --ignore-scripts`.

This package uses Node.js 26 or later and npm 12. npm 12 refuses Git
dependencies by default, so a host adds `allow-git=root` to its `.npmrc`.

Host projects run `scripts/build-consumer.mjs` before development, build,
typecheck, and test commands. The helper builds local shared source, updates a
local installed copy when needed, and checks the required public exports. It
also serializes concurrent host builds so no host reads partial output.

## Development

```sh
npm install
npm run format:check
npm run lint
npm run typecheck
npm run build
npm test
./scripts/check-repository.sh
```

The repository check builds the package one time, then runs the other checks
at the same time through `scripts/run-parallel.mjs`, the slowest first. It
also runs the 14-day dependency policy, dependency audit, and React Doctor.
React Doctor must report score 100 with zero diagnostics.

`scripts/audit-gate.mjs` fails on each high or critical npm advisory. An entry
in `audit-exceptions.json` accepts one advisory until its `until` date, when
the fixed release is younger than the 14-day release age. An expired entry
fails. Host projects run `node_modules/@opendle/ui/scripts/audit-gate.mjs`
with their own exception file.

The gate checks the versions of React Doctor, its `oxlint` engine and its
rules, and rejects skipped checks. Change the versions in
`scripts/check-react-doctor-runtime.mjs` with each update of the CLI.
`doctor.config.json` turns off `no-high-complexity-react-function`: it counts
the branches of a component, and most large components here are one control
with many options.

TypeScript 7 (`@typescript/native`) builds the package and checks the types.
`typescript-eslint` needs the TypeScript 6 API, so `typescript` is an alias of
`@typescript/typescript6`. Remove the alias when `typescript-eslint` supports
TypeScript 7.

The `minimatch` override uses `11.0.9` to fix `GHSA-g3hv-75wg-m249` and
`GHSA-cf2h-pxjq-68xw`. Remove it
when `eslint`, `@eslint/config-array`, and `typescript-eslint` releases that
require `minimatch` 11 are 14 days old.

Dependabot opens grouped pull requests for npm and GitHub Actions each week.
`.github/dependabot.yml` sets a 14-day cooldown and one group for version
updates and one group for security updates in each ecosystem.

Read [`AGENTS.md`](AGENTS.md) before work. Use the skills in
[`.claude/skills/`](.claude/skills/) for design-system work, repository
tooling, and self-review.

## License

This project uses the Functional Source License, Version 1.1, ALv2 Future
License (`FSL-1.1-ALv2`). Each version receives the Apache License 2.0 on the
second anniversary of the date that version is made available. See
[`LICENSE.md`](LICENSE.md).
