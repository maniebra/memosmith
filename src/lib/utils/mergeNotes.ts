import { dirNotePath, displayNoteName, displayNotePath } from "./path";

/**
 * One note: the folder page first, then each note under it as a heading.
 * ponytail: wikilinks to the old notes stay, rewrite them if broken links show up.
 */
export function mergedFolderNote(
  folder: string,
  notes: { path: string; text: string }[],
): string {
  const own = dirNotePath(folder);

  return notes
    .filter((note) => note.path === own || note.path.startsWith(`${folder}/`))
    .sort((a, b) =>
      displayNotePath(a.path).localeCompare(displayNotePath(b.path)),
    )
    .map((note) => section(folder, note.path, note.text))
    .filter((part) => part.length > 0)
    .join("\n\n");
}

function section(folder: string, path: string, text: string) {
  const body = text.replace(/\s+$/, "");
  const title = displayNotePath(path);

  if (title === folder) {
    return body;
  }

  const depth = title.slice(folder.length + 1).split("/").length;
  const heading = `${"#".repeat(Math.min(depth, 6))} ${displayNoteName(path)}`;

  return body ? `${heading}\n\n${body}` : heading;
}
