import { Link } from "@lucide/svelte";
import { blockStyleItems } from "./blockStyleMenu";
import { MEDIA_LINE } from "../../../lib/utils/markdownMedia";
import { spotifyItem } from "../../../lib/utils/spotify";
import { youtubeVideo } from "../../../lib/utils/youtube";
import type { ContextMenuItem } from "../ContextMenu.svelte";
import type { Editor } from "./types";

/** Menu of a right-clicked media preview: alignment, plus a player's link. */
export function mediaMenuItems(e: Editor, preview: HTMLElement) {
  const range = e.lineRangeFor(preview);
  const line = range ? e.value.slice(range.start, range.end) : "";
  const source = MEDIA_LINE.exec(line)?.[3]?.trim() ?? "";
  const link = spotifyItem(source) || youtubeVideo(source) ? source : null;
  const items: ContextMenuItem[] = [];

  if (e.props.editable && range) {
    items.push(
      ...blockStyleItems((key) => e.t(key), (patch) =>
        e.setMediaOption(range, patch),
      ),
    );
  }

  if (link) {
    if (items.length) {
      items.push({ separator: true });
    }

    items.push({
      label: e.t("editor.copyLink"),
      icon: Link,
      onSelect: () => navigator.clipboard.writeText(link),
    });
  }

  return items;
}
