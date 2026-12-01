import { AlignCenter, AlignLeft, AlignRight } from "@lucide/svelte";
import type { I18nKey } from "../../../lib/locales/en";
import type { TextAlign, TextDir } from "../../../lib/utils/markdownInline";
import type { ContextMenuItem } from "../ContextMenu.svelte";

const ICONS = { left: AlignLeft, center: AlignCenter, right: AlignRight };
type Patch = { align?: TextAlign | null; dir?: TextDir | null };

function choices(
  title: I18nKey,
  kind: "align" | "dir",
  values: readonly string[],
  keys: Record<string, I18nKey>,
  label: (key: I18nKey) => string,
  apply: (patch: Patch) => void,
): ContextMenuItem {
  return {
    label: label(title),
    children: values.map((value) => {
      const icon = kind === "align" ? ICONS[value as keyof typeof ICONS] : undefined;

      return {
        label: label(keys[value]),
        ...(icon ? { icon } : {}),
        onSelect: () =>
          apply(
            kind === "align"
              ? { align: value === "auto" ? "start" : (value as TextAlign) }
              : { dir: value as TextDir },
          ),
      };
    }),
  };
}

/** Alignment and direction, each with an auto choice, for one block. */
export function blockStyleItems(
  label: (key: I18nKey) => string,
  apply: (patch: Patch) => void,
): ContextMenuItem[] {
  return [
    choices(
      "editor.tableAlign",
      "align",
      ["left", "center", "right", "auto"],
      {
        left: "editor.alignLeft",
        center: "editor.alignCenter",
        right: "editor.alignRight",
        auto: "editor.alignAuto",
      },
      label,
      apply,
    ),
    choices(
      "editor.tableDirection",
      "dir",
      ["ltr", "rtl", "auto"],
      {
        ltr: "editor.dirLtr",
        rtl: "editor.dirRtl",
        auto: "editor.dirAuto",
      },
      label,
      apply,
    ),
  ];
}
