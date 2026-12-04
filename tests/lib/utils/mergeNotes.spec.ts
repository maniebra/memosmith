import { describe, expect, it } from "vitest";
import { mergedFolderNote } from "../../../src/lib/utils/mergeNotes";

describe("merged folder note", () => {
  it("puts the folder page first and nests the rest", () => {
    const text = mergedFolderNote("proj", [
      { path: "proj/sub/b.md", text: "deep\n" },
      { path: "proj/a.md", text: "child" },
      { path: "proj/proj.dir.md", text: "page" },
      { path: "proj/sub/sub.dir.md", text: "" },
    ]);

    expect(text).toBe(
      "page\n\n# a\n\nchild\n\n# sub\n\n## b\n\ndeep",
    );
  });
});
