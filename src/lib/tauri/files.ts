import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { translate } from "../i18n";
import { confirm } from "../utils/confirm";
import type { PageMeta, SpaceMeta } from "../utils/pageMeta";

export function readNote(path: string) {
  return invoke<string>("read_note", { path });
}

export function writeNote(path: string, contents: string) {
  return invoke("write_note", { path, contents });
}

export async function chooseSpaceRoot() {
  const selectedPath = await open({ directory: true, multiple: false });

  return typeof selectedPath === "string" ? selectedPath : null;
}

export async function chooseSavePath(defaultPath: string) {
  const selected = await save({
    defaultPath,
    filters: [{ name: "Markdown", extensions: ["md"] }],
  });

  return typeof selected === "string" ? selected : null;
}

export function listSpace(root: string) {
  return invoke<string[]>("list_space", { root });
}

export function createNote(path: string) {
  return invoke("create_note", { path });
}

/** Templates visible from `folder`, nearest `.templates` first to win. */
export function listTemplates(root: string, folder: string) {
  return invoke<{ name: string; text: string }[]>("list_templates", {
    root,
    folder,
  });
}

/** Every template in the space, with the folder its `.templates` sits in. */
export function listAllTemplates(root: string) {
  return invoke<{ folder: string; name: string; text: string }[]>(
    "list_all_templates",
    { root },
  );
}

/** Slide Shells: `.slide-shells/*.css` in the space, named by file stem. */
export function listSlideShells(root: string) {
  return invoke<{ name: string; text: string }[]>("list_slide_shells", {
    root,
  });
}

export function renamePath(from: string, to: string) {
  return invoke("rename_path", { from, to });
}

export function deletePath(path: string) {
  return invoke("delete_path", { path });
}

/** Moves `folder/name.dir.md` to `name.md` when the folder holds nothing else. */
export function collapseDirNote(folder: string) {
  return invoke<boolean>("collapse_dir_note", { folder });
}

/** Replaces `folder` with `<name>.md` holding `contents`, when every file is a note. */
export function mergeDirNote(folder: string, contents: string) {
  return invoke("merge_dir_note", { folder, contents });
}

/** Stored asset path, absolute and `/`-separated. */
export function writeAsset(dir: string, name: string, bytes: number[]) {
  return invoke<string>("write_asset", { dir, name, bytes });
}

export function copyAsset(dir: string, source: string) {
  return invoke<string>("copy_asset", { dir, source });
}

/** Number of unreferenced asset files deleted under `dir`. */
export function pruneAssets(dir: string) {
  return invoke<number>("prune_assets", { dir });
}

/** Path of a `.memotheme` file the user picked, or null. */
export async function chooseThemeFile() {
  const selected = await open({
    multiple: false,
    filters: [{ name: "Memosmith theme", extensions: ["memotheme"] }],
  });

  return typeof selected === "string" ? selected : null;
}

/** Path of a Slide Shell `.css` file the user picked, or null. */
export async function chooseSlideShellFile() {
  const selected = await open({
    multiple: false,
    filters: [{ name: "Slide Shell", extensions: ["css"] }],
  });

  return typeof selected === "string" ? selected : null;
}

export async function chooseFiles() {
  const selected = await open({ multiple: true });

  return Array.isArray(selected) ? selected : selected ? [selected] : [];
}

export function confirmDelete(name: string) {
  return confirm({
    title: translate("common.deleteTitle"),
    message: translate("dialog.deleteConfirm", { name }),
    confirmLabel: translate("common.delete"),
    danger: true,
  });
}

export function searchNotes(root: string, query: string) {
  return invoke<string[]>("search_notes", { root, query });
}

export function loadSpaceMeta(root: string) {
  return invoke<SpaceMeta>("load_space_meta", { root });
}

export function savePageMeta(root: string, path: string, meta: PageMeta) {
  return invoke("save_page_meta", { root, path, meta });
}

export function saveSpaceMeta(root: string, meta: SpaceMeta) {
  return invoke("save_space_meta", { root, meta });
}

export function renamePageMeta(
  root: string,
  from: string,
  to: string,
  folder: boolean,
) {
  return invoke("rename_page_meta", { root, from, to, folder });
}

export function deletePageMeta(root: string, path: string, folder: boolean) {
  return invoke("delete_page_meta", { root, path, folder });
}
