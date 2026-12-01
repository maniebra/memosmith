/** Keep paths exchanged with Tauri portable between Windows and Unix. */
export function normalizePath(path: string): string {
  const normalized = path.replace(/\\/g, "/");
  const prefix = normalized.startsWith("//") ? "//" : "";

  return `${prefix}${normalized.slice(prefix.length).replace(/\/{2,}/g, "/")}`;
}

export function joinPath(...parts: string[]): string {
  return normalizePath(parts.filter(Boolean).join("/"));
}

export function dirname(filePath: string): string {
  const path = normalizePath(filePath);
  const index = path.lastIndexOf("/");

  return index === -1 ? "" : path.slice(0, index);
}

export function isAbsolutePath(filePath: string): boolean {
  const path = normalizePath(filePath);

  return path.startsWith("/") || /^[a-z]:\//i.test(path);
}

/** Returns `path` relative to `directory`, or null when it lies elsewhere. */
export function relativePath(
  directory: string,
  filePath: string,
): string | null {
  const base = normalizePath(directory).replace(/\/+$/, "");
  const path = normalizePath(filePath);
  const prefix = `${base}/`;

  return base && path.startsWith(prefix) ? path.slice(prefix.length) : null;
}

export function basename(filePath: string): string {
  return filePath.split(/[\\/]/).pop() || "Note";
}

const NOTE_EXTENSIONS = /\.(md|markdown|txt)$/i;

export function stripNoteExtension(name: string): string {
  return name.replace(NOTE_EXTENSIONS, "");
}

export function withNoteExtension(name: string): string {
  return NOTE_EXTENSIONS.test(name) ? name : `${name}.md`;
}

/** A folder is a note too: its markdown lives inside it as <folder>.dir.md. */
export function dirNoteName(folderName: string): string {
  return `${folderName}.dir.md`;
}

export function dirNotePath(folderPath: string): string {
  return `${folderPath}/${dirNoteName(basename(folderPath))}`;
}

export function isDirNotePath(notePath: string): boolean {
  const segments = notePath.split("/");
  const name = segments[segments.length - 1] ?? "";
  const parentName = segments[segments.length - 2];

  return Boolean(parentName && name === dirNoteName(parentName));
}

/** True when `folder` has its own page and no notes under it. */
export function dirNoteIsAlone(notes: string[], folder: string): boolean {
  const own = dirNotePath(folder);
  const prefix = `${folder}/`;

  return (
    notes.includes(own) &&
    notes.every((note) => note === own || !note.startsWith(prefix))
  );
}

/** Those folders, deepest first, so a parent is judged after its children. */
export function aloneDirNotes(notes: string[]): string[] {
  return notes
    .filter(isDirNotePath)
    .map((note) => note.slice(0, note.lastIndexOf("/")))
    .filter((folder) => dirNoteIsAlone(notes, folder))
    .sort((a, b) => b.length - a.length);
}

/** A collapsed folder page now lives at `<folder>.md`. Other paths stay put. */
export function collapsedNotePath(notes: string[], notePath: string): string {
  if (notes.includes(notePath) || !isDirNotePath(notePath)) {
    return notePath;
  }

  const file = withNoteExtension(notePath.slice(0, notePath.lastIndexOf("/")));

  return notes.includes(file) ? file : notePath;
}

export function entryPathFromNote(notePath: string): string {
  return isDirNotePath(notePath)
    ? notePath.split("/").slice(0, -1).join("/")
    : notePath;
}

export function displayNotePath(notePath: string): string {
  if (isDirNotePath(notePath)) {
    return notePath.split("/").slice(0, -1).join("/");
  }

  const segments = notePath.split("/");
  const name = segments[segments.length - 1] ?? "";

  return [...segments.slice(0, -1), stripNoteExtension(name)].join("/");
}

export function displayNoteName(notePath: string): string {
  return basename(displayNotePath(notePath));
}
