import { confirm } from "../../lib/utils/confirm";
import { mergeDirNote, readNote, saveSpaceMeta } from "../../lib/tauri/files";
import { mergedFolderNote } from "../../lib/utils/mergeNotes";
import {
  dirNotePath,
  displayNotePath,
  withNoteExtension,
} from "../../lib/utils/path";
import type { EditorPageContext } from "./editorPageContext";
import { deletedMeta, pathTaken } from "./editorPageUtils";

type Core = {
  flushNoteSave: () => Promise<void>;
  setEditorText: (text: string, nextPath: string | null) => void;
};

export type MergeHost = {
  context: EditorPageContext;
  core: Core;
  refreshSpace: () => Promise<void>;
  spacePath: (relativePath: string) => string;
};

/** Turns a folder of notes into one note. Other files stay put. */
export async function mergeFolderIntoNote(host: MergeHost, folder: string) {
  const own = dirNotePath(folder);
  const notes = host.context.spaceNotes.filter(
    (note) => note === own || note.startsWith(`${folder}/`),
  );
  const target = withNoteExtension(folder);

  if (!notes.some((note) => note !== own)) {
    return;
  }

  if (pathTaken(host.context.spaceNotes, target)) {
    host.context.statusMessage = host.context.t("app.moveConflict", {
      name: displayNotePath(target),
    });
    return;
  }

  if (readableInside(host, folder)) {
    host.context.statusMessage = "Folder still has files";
    return;
  }

  const ok = await confirm({
    title: "Merge into note",
    message: `Merge every note in ${displayNotePath(folder)} into one note? The folder is replaced.`,
    confirmLabel: "Merge",
    danger: true,
  });

  if (!ok) {
    return;
  }

  await host.core.flushNoteSave();
  const text = mergedFolderNote(folder, await noteBodies(host, notes));

  try {
    await mergeDirNote(host.spacePath(folder), text);
  } catch (error) {
    host.context.statusMessage =
      error instanceof Error ? error.message : String(error);
    return;
  }

  pointAtNote(host, folder, target, text);
  await saveMergedMeta(host, folder, target);
  await host.refreshSpace();
  host.context.statusMessage = `Merged into ${displayNotePath(target)}`;
}

function readableInside(host: MergeHost, folder: string) {
  const prefix = `${folder}/`;

  return host.context.readables.some((entry) => {
    const where = entry.folder ?? "";
    return where === folder || where.startsWith(prefix);
  });
}

async function noteBodies(host: MergeHost, notes: string[]) {
  const active = host.context.activeRelativePath;

  return Promise.all(
    notes.map(async (path) => ({
      path,
      text:
        path === active
          ? host.context.contents
          : (host.context.noteContents[path] ??
            (await readNote(host.spacePath(path)))),
    })),
  );
}

function pointAtNote(
  host: MergeHost,
  folder: string,
  target: string,
  text: string,
) {
  const own = dirNotePath(folder);
  const prefix = `${folder}/`;
  const hit = (id: string) => id === own || id.startsWith(prefix);
  const map = (ids: string[]) => [
    ...new Set(ids.map((id) => (hit(id) ? target : id))),
  ];

  host.context.openTabs = map(host.context.openTabs);
  host.context.pinnedTabs = map(host.context.pinnedTabs);

  if (host.context.activeTab && hit(host.context.activeTab)) {
    host.context.activeTab = target;
  }

  const path = host.context.path;
  const abs = host.spacePath(folder);

  if (path === host.spacePath(own) || path?.startsWith(`${abs}/`)) {
    host.core.setEditorText(text, host.spacePath(target));
  }
}

async function saveMergedMeta(
  host: MergeHost,
  folder: string,
  target: string,
) {
  const root = host.context.spaceRoot;

  if (!root) {
    return;
  }

  const current = host.context.spaceMeta[folder];
  const meta = deletedMeta(host.context.spaceMeta, folder, true);

  if (current) {
    meta[target] = { ...meta[target], ...current };
  }

  host.context.spaceMeta = meta;
  await saveSpaceMeta(root, meta);
}
