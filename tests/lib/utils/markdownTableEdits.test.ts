const assert = (ok: unknown, msg: string) => {
  if (!ok) throw new Error(msg);
};

import {
  editMarkdownTable,
  renderDocument,
} from "../../../src/lib/utils/markdown";

const table = "| a | b |\n| --- | --- |\n| 1 | 2 |\n| 3 | 4 |";

assert(
  editMarkdownTable(table, { type: "delete-row", row: 1 }) ===
    "| a | b |\n| --- | --- |\n| 3 | 4 |",
  "delete-row drops that row only",
);

assert(
  editMarkdownTable(table, { type: "delete-column", column: 0 }) ===
    "| b |\n| --- |\n| 2 |\n| 4 |",
  "delete-column drops that column from every row",
);

assert(
  editMarkdownTable("| a |\n| --- |", { type: "delete-column", column: 0 }) ===
    "| a |\n| --- |",
  "the last column is kept",
);

assert(
  editMarkdownTable("| a |\n| --- |", { type: "delete-row", row: 0 }) ===
    "| a |\n| --- |",
  "the last row is kept",
);

const aligned = editMarkdownTable(
  editMarkdownTable(table, { type: "set-table-align", align: "center" }),
  { type: "set-cell-align", row: 1, column: 0, align: "right" },
);
assert(
  aligned.includes("| :---: | :---: |"),
  "table align writes every column",
);
assert(aligned.includes("align=right"), "cell align serializes");
const directed = editMarkdownTable(aligned, {
  type: "set-table-dir",
  dir: "rtl",
});
assert(
  directed.includes("{:: dir=rtl ::}"),
  "table direction serializes on the separator",
);
const cellDir = editMarkdownTable(directed, {
  type: "set-cell-dir",
  row: 1,
  column: 1,
  dir: "ltr",
});
assert(cellDir.includes("dir=ltr"), "cell direction serializes");
const html = renderDocument(cellDir);
assert(
  html.includes('dir="rtl"') &&
    html.includes("text-align:right") &&
    html.includes("text-align:center") &&
    html.includes('dir="ltr"'),
  "table and cell align and direction render",
);
assert(
  editMarkdownTable(cellDir, {
    type: "set-cell-text",
    row: 1,
    column: 0,
    text: "Hi",
  }).includes("align=right"),
  "editing a cell keeps its align",
);
assert(
  editMarkdownTable(directed, { type: "set-table-dir" }).includes(
    "dir=rtl",
  ) === false,
  "clearing table direction drops the marker",
);
assert(
  editMarkdownTable(aligned, {
    type: "set-table-align",
    align: null,
  }).includes(":---:") === false,
  "clearing table align drops the column markers",
);

console.log("table edits ok");
