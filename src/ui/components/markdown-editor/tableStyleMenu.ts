import { AlignCenter, AlignLeft, AlignRight } from "@lucide/svelte";
import type { I18nKey } from "../../../lib/locales/en";
import type { TableEdit } from "../../../lib/utils/markdownTableModel";
import type { ContextMenuItem } from "../ContextMenu.svelte";

const ICONS = { left: AlignLeft, center: AlignCenter, right: AlignRight };
const ALIGN = ["left", "center", "right", "default"] as const;
const DIR = ["ltr", "rtl", "auto"] as const;
const ALIGN_KEYS = {
  table: {
    left: "editor.tableAlignLeft",
    center: "editor.tableAlignCenter",
    right: "editor.tableAlignRight",
    default: "editor.tableAlignDefault",
  },
  cell: {
    left: "editor.cellAlignLeft",
    center: "editor.cellAlignCenter",
    right: "editor.cellAlignRight",
    default: "editor.cellAlignDefault",
  },
} as const satisfies Record<string, Record<string, I18nKey>>;
const DIR_KEYS = {
  table: {
    ltr: "editor.tableDirLtr",
    rtl: "editor.tableDirRtl",
    auto: "editor.tableDirDefault",
  },
  cell: {
    ltr: "editor.cellDirLtr",
    rtl: "editor.cellDirRtl",
    auto: "editor.cellDirDefault",
  },
} as const satisfies Record<string, Record<string, I18nKey>>;

export function tableStyleEdit(
  action: string,
  row: number,
  column: number,
): TableEdit | null {
  const [scope, kind, value] = action.split("-");

  if ((scope !== "table" && scope !== "cell") || !kind) {
    return null;
  }

  if (kind === "align") {
    const align =
      value === "left" || value === "center" || value === "right"
        ? value
        : null;

    return scope === "table"
      ? { type: "set-table-align", align }
      : { type: "set-cell-align", row, column, align };
  }

  if (kind === "dir") {
    const dir =
      value === "ltr" || value === "rtl" || value === "auto" ? value : undefined;

    return scope === "table"
      ? { type: "set-table-dir", dir }
      : { type: "set-cell-dir", row, column, dir };
  }

  return null;
}

function submenu(
  title: I18nKey,
  kind: "align" | "dir",
  keys: Record<"table" | "cell", Record<string, I18nKey>>,
  values: readonly string[],
  label: (key: I18nKey) => string,
  run: (action: string) => void,
): ContextMenuItem {
  const children: ContextMenuItem[] = [];

  for (const scope of ["table", "cell"] as const) {
    if (children.length) {
      children.push({ separator: true });
    }

    for (const value of values) {
      const icon =
        kind === "align" ? ICONS[value as keyof typeof ICONS] : undefined;

      children.push({
        label: label(keys[scope][value]),
        ...(icon ? { icon } : {}),
        onSelect: () => run(`${scope}-${kind}-${value}`),
      });
    }
  }

  return { label: label(title), children };
}

export function tableStyleItems(
  label: (key: I18nKey) => string,
  run: (action: string) => void,
): ContextMenuItem[] {
  return [
    submenu("editor.tableAlign", "align", ALIGN_KEYS, ALIGN, label, run),
    submenu("editor.tableDirection", "dir", DIR_KEYS, DIR, label, run),
  ];
}
