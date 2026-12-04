import {
  collapseDirNote,
  confirmDelete,
  createNote,
  deletePageMeta,
  deletePath,
  pruneAssets,
  readNote,
  renamePageMeta,
  renamePath,
  saveSpaceMeta,
  writeNote,
} from "../../lib/tauri/files";
import { cleanPageMeta } from "../../lib/utils/pageMeta";
import {
  basename,
  aloneDirNotes,
  dirNoteIsAlone,
  dirNoteName,
  dirNotePath,
  displayNotePath,
  entryPathFromNote,
  isDirNotePath,
  stripNoteExtension,
  withNoteExtension,
} from "../../lib/utils/path";
import type { EditorPageContext } from "./editorPageContext";
import { mergeFolderIntoNote } from "./mergeFolderNote";
import {
  deletedMeta,
  deletedNoteContents,
  moveTarget,
  pathTaken,
  renameTarget,
  renamedMeta,
  renamedNoteContents,
} from "./editorPageUtils";

type EntryCore = {
  flushNoteSave: () => Promise<void>;
  setEditorText: (text: string, nextPath: string | null) => void;
};

export function createEntryActions(
  context: EditorPageContext,
  core: EntryCore,
  refreshSpace: () => Promise<void>,
  spacePath: (relativePath: string) => string,
) {
  const service = new EntryActions(context, core, refreshSpace, spacePath);
  return {
    deleteSpaceEntry: service.deleteSpaceEntry.bind(service),
    moveSpaceEntry: service.moveSpaceEntry.bind(service),
    orderSiblings: service.applySiblingOrder.bind(service),
    renameSpaceEntry: service.renameSpaceEntry.bind(service),
    convertNoteToFolder: service.convertNoteToFolder.bind(service),
    convertFolderToNote: service.convertFolderToNote.bind(service),
    mergeFolderNotes: service.mergeFolderNotes.bind(service),
    collapseEmptyFolders: service.collapseEmptyFolders.bind(service),
  };
}

/** Skip collapsing a folder the user just created, until the next refresh. */
let keptFolder: string | null = null;

export function keepEmptyFolder(folder: string | null) {
  keptFolder = folder;
}

class EntryActions {
  constructor(
    private context: EditorPageContext,
    private core: EntryCore,
    private refreshSpace: () => Promise<void>,
    private spacePath: (relativePath: string) => string,
  ) {}

  async renameSpaceEntry(relativePath: string, name: string) {
    // A folder's <name>.dir.md is the folder: rename the folder instead.
    const target = entryPathFromNote(relativePath);
    await this.applyMove(
      target,
      renameTarget(this.context.spaceNotes, target, name),
    );
  }

  /** Turns the note `a/b.md` into the folder `a/b` holding its `b.dir.md`. */
  async convertNoteToFolder(relativePath: string) {
    const folder = stripNoteExtension(relativePath);
    const target = dirNotePath(folder);

    if (isDirNotePath(relativePath) || folder === relativePath) {
      return;
    }

    if (pathTaken(this.context.spaceNotes, folder)) {
      this.context.statusMessage = this.context.t("app.moveConflict", {
        name: displayNotePath(folder),
      });
      return;
    }

    // The dir note is a note like any other, so the rest is a plain move.
    keepEmptyFolder(folder);
    const next = { folder: false, path: target };

    try {
      await this.applyMove(relativePath, next, async () => {
        const text = await readNote(this.spacePath(relativePath));
        await createNote(this.spacePath(target));
        await writeNote(this.spacePath(target), text);
        await deletePath(this.spacePath(relativePath));
      });
    } finally {
      keepEmptyFolder(null);
    }
  }

  mergeFolderNotes(folder: string) {
    return mergeFolderIntoNote(
      {
        context: this.context,
        core: this.core,
        refreshSpace: () => this.refreshSpace(),
        spacePath: (path) => this.spacePath(path),
      },
      folder,
    );
  }

  /** Turns `a/b/b.dir.md` back into `a/b.md` when `a/b` holds nothing else. */
  async convertFolderToNote(folder: string, quiet = false) {
    const from = dirNotePath(folder);
    const target = withNoteExtension(folder);

    if (!dirNoteIsAlone(this.context.spaceNotes, folder)) {
      return;
    }

    if (
      this.folderHasReadable(folder) ||
      pathTaken(this.context.spaceNotes, target)
    ) {
      return;
    }

    const next = { folder: false, path: target };
    const moved = await this.applyMove(from, next, () =>
      collapseDirNote(this.spacePath(folder)),
    );

    if (!moved) {
      if (!quiet) {
        this.context.statusMessage = "Folder still has files";
      }
      return;
    }

    await this.foldFolderMeta(folder, target);
  }

  /** Collapses every folder that no longer holds a file, deepest first. */
  async collapseEmptyFolders() {
    for (const folder of aloneDirNotes(this.context.spaceNotes)) {
      if (folder !== keptFolder) {
        await this.convertFolderToNote(folder, true);
      }
    }
  }

  /**
   * Moves an entry into `destFolder` ("" = space root), keeping its name.
   * `siblingOrder` are the destination's sibling paths in their wanted order.
   */
  async moveSpaceEntry(
    relativePath: string,
    destFolder: string,
    siblingOrder: string[] = [],
  ) {
    const target = moveTarget(relativePath, destFolder);

    if (target && pathTaken(this.context.spaceNotes, target)) {
      this.context.statusMessage = this.context.t("app.moveConflict", {
        name: displayNotePath(target),
      });
      return;
    }

    if (target) {
      const folder = !this.context.spaceNotes.includes(relativePath);
      await this.applyMove(relativePath, { folder, path: target });
    }

    await this.applySiblingOrder(siblingOrder);
  }

  /** Pins siblings to their listed positions so name sorting stops applying. */
  async applySiblingOrder(paths: string[]) {
    if (paths.length < 2) {
      return;
    }

    const meta = { ...this.context.spaceMeta };

    paths.forEach((path, index) => {
      meta[path] = cleanPageMeta({ ...meta[path], order: index });
    });

    this.context.spaceMeta = meta;
    await saveSpaceMeta(this.context.spaceRoot!, meta);
  }

  private async applyMove(
    relativePath: string,
    next: ReturnType<typeof renameTarget>,
    move?: () => Promise<boolean | void>,
  ) {
    await this.core.flushNoteSave();
    if (move) {
      if ((await move()) === false) {
        return false;
      }
    } else {
      await renamePath(this.spacePath(relativePath), this.spacePath(next.path));
      await renameDirectoryNote(
        this.context,
        relativePath,
        next,
        this.spacePath,
      );
    }
    this.updateOpenPath(relativePath, next);
    await renamePageMeta(
      this.context.spaceRoot!,
      relativePath,
      next.path,
      next.folder,
    );
    this.context.spaceMeta = renamedMeta(
      this.context.spaceMeta,
      relativePath,
      next.path,
      next.folder,
    );
    this.context.noteContents = renamedNoteContents(
      this.context.noteContents,
      relativePath,
      next.path,
      next.folder,
    );
    await this.refreshSpace();
    this.context.statusMessage = this.context.t("app.renamedTo", {
      name: displayNotePath(next.path),
    });
    return true;
  }

  async deleteSpaceEntry(relativePath: string) {
    await this.core.flushNoteSave();
    if (!(await confirmDelete(relativePath))) {
      return;
    }
    const isFolder = !this.context.spaceNotes.includes(relativePath);
    await deletePath(this.spacePath(relativePath));
    if (this.activeTabDeleted(relativePath, isFolder)) {
      this.context.activeTab = null;
      this.context.activeDatabaseId = null;
    }
    if (
      this.context.path === this.spacePath(relativePath) ||
      (isFolder &&
        this.context.path?.startsWith(`${this.spacePath(relativePath)}/`))
    ) {
      this.core.setEditorText("", null);
    }
    await deletePageMeta(this.context.spaceRoot!, relativePath, isFolder);
    this.context.spaceMeta = deletedMeta(
      this.context.spaceMeta,
      relativePath,
      isFolder,
    );
    this.context.noteContents = deletedNoteContents(
      this.context.noteContents,
      relativePath,
      isFolder,
    );
    await pruneAssets(this.pruneRoot(relativePath));
    await this.refreshSpace();
    this.context.statusMessage = this.context.t("app.deleted", {
      name: displayNotePath(relativePath),
    });
  }

  private updateOpenPath(
    from: string,
    next: ReturnType<typeof renameTarget>,
  ) {
    const fromPath = this.spacePath(from);
    this.updateActiveTabPath(from, next);
    const fromDirNote = this.spacePath(dirNotePath(from));

    if (next.folder && this.context.path === fromDirNote) {
      this.context.path = this.spacePath(dirNotePath(next.path));
    } else if (this.context.path === fromPath) {
      this.context.path = this.spacePath(next.path);
    } else if (next.folder && this.context.path?.startsWith(`${fromPath}/`)) {
      this.context.path = this.context.path.replace(
        fromPath,
        this.spacePath(next.path),
      );
    }

    if (isDirNotePath(from) && !next.folder) {
      this.context.remapNotePath(from, next.path);
    }
  }

  private updateActiveTabPath(
    from: string,
    next: ReturnType<typeof renameTarget>,
  ) {
    const active = this.context.activeTab;

    if (!active || active.startsWith("db:")) {
      return;
    }

    if (next.folder && active === dirNotePath(from)) {
      this.context.activeTab = dirNotePath(next.path);
    } else if (active === from) {
      this.context.activeTab = next.path;
    } else if (next.folder && active.startsWith(`${from}/`)) {
      this.context.activeTab = `${next.path}/${active.slice(from.length + 1)}`;
    }
  }

  private activeTabDeleted(relativePath: string, folder: boolean) {
    const active = this.context.activeTab;

    return Boolean(
      active &&
        !active.startsWith("db:") &&
        (active === relativePath ||
          (folder && active.startsWith(`${relativePath}/`))),
    );
  }

  private folderHasReadable(folder: string) {
    return this.context.readables.some((entry) => (entry.folder ?? "") === folder);
  }

  /** Sidebar order lives on the folder path; the note path needs it now. */
  private async foldFolderMeta(folder: string, target: string) {
    const current = this.context.spaceMeta[folder];

    if (!current || !this.context.spaceRoot) {
      return;
    }

    const meta = { ...this.context.spaceMeta };

    meta[target] = { ...meta[target], ...current };
    delete meta[folder];
    this.context.spaceMeta = meta;
    await saveSpaceMeta(this.context.spaceRoot, meta);
  }

  private pruneRoot(relativePath: string) {
    const parent = relativePath.includes("/")
      ? relativePath.slice(0, relativePath.lastIndexOf("/"))
      : "";
    return parent ? this.spacePath(parent) : this.context.spaceRoot!;
  }
}

async function renameDirectoryNote(
  context: EditorPageContext,
  from: string,
  next: ReturnType<typeof renameTarget>,
  spacePath: (relativePath: string) => string,
) {
  if (!next.folder || basename(from) === basename(next.path)) {
    return;
  }
  const dirNote = `${from}/${dirNoteName(basename(from))}`;
  if (!context.spaceNotes.includes(dirNote)) {
    return;
  }
  await renamePath(
    spacePath(`${next.path}/${dirNoteName(basename(from))}`),
    spacePath(dirNotePath(next.path)),
  );
}
