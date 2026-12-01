import type {
  MarkdownTable,
  TableCell,
  TableDirection,
  TableEdit,
} from "./markdownTableModel";

const TABLE_DIR_SUFFIX = /\s*\{::\s*dir=(ltr|rtl|auto)\s*::\}\s*$/;

export function stripTableDir(line: string) {
  const match = TABLE_DIR_SUFFIX.exec(line);

  return {
    line: match ? line.slice(0, match.index).trimEnd() : line,
    dir: match?.[1] as TableDirection | undefined,
  };
}

export function tableDirSuffix(dir?: TableDirection) {
  return dir ? ` {:: dir=${dir} ::}` : "";
}

export function readCellStyle(cell: TableCell, key: string, value?: string) {
  if (
    key === "align" &&
    (value === "left" || value === "center" || value === "right")
  ) {
    cell.align = value;
  } else if (key === "dir" && (value === "ltr" || value === "rtl" || value === "auto")) {
    cell.dir = value;
  }
}

function escapedTableText(text: string) {
  return text.replace(/\n/g, " ").replace(/\|/g, "\\|");
}

export function serializedTableCell(cell: TableCell) {
  const meta = [
    cell.covered ? "covered" : "",
    cell.colspan > 1 ? `colspan=${cell.colspan}` : "",
    cell.rowspan > 1 ? `rowspan=${cell.rowspan}` : "",
    cell.background ? `bg=${cell.background}` : "",
    cell.align ? `align=${cell.align}` : "",
    cell.dir ? `dir=${cell.dir}` : "",
  ].filter(Boolean);
  const text = escapedTableText(cell.text);

  return `${meta.length ? `{:: ${meta.join(" ")} ::} ` : ""}${text}`;
}

/** Table-wide and per-cell align/direction. False when `edit` is something else. */
export function applyTableStyle(
  table: MarkdownTable,
  edit: TableEdit,
  cell?: TableCell,
) {
  if (edit.type === "set-table-align") {
    table.alignments = table.alignments.map(() => edit.align);
    return true;
  }

  if (edit.type === "set-table-dir") {
    table.dir = edit.dir;
    return true;
  }

  if (!cell || cell.covered) {
    return false;
  }

  if (edit.type === "set-cell-align") {
    cell.align = edit.align ?? undefined;
    return true;
  }

  if (edit.type === "set-cell-dir") {
    cell.dir = edit.dir;
    return true;
  }

  return false;
}
