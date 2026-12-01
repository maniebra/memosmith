import { assetFolder } from "./assets";
import { attribute, blockJustify, type TextDir } from "./markdownInline";
import { spotifyMedia } from "./spotify";
import { youtubeMedia } from "./youtube";

export const MEDIA_LINE = /^(\s*)!\[([^\]\n]*)\]\(([^)\n]+)\)\s*$/;

export type MediaOptions = {
  width?: number;
  align?: "left" | "center" | "right" | "start";
  dir?: TextDir;
};

export function isMediaLine(line: string) {
  return MEDIA_LINE.test(line);
}

/** Pipe options in the alt text: `![alt|center|400](src)`. */
export function mediaOptions(line: string): MediaOptions {
  const parts = MEDIA_LINE.exec(line)?.[2].split("|").slice(1) ?? [];
  const width = parts.find((part) => /^\d+$/.test(part));
  const align = parts.find((part) => /^(left|center|right|start)$/.test(part));
  const dir = parts.find((part) => /^(ltr|rtl|auto)$/.test(part));

  return {
    width: width ? Number(width) : undefined,
    align: align as MediaOptions["align"],
    dir: dir as MediaOptions["dir"],
  };
}

export function withMediaOptions(
  line: string,
  options: {
    width?: number | null;
    align?: MediaOptions["align"] | null;
    dir?: MediaOptions["dir"] | null;
  },
) {
  const media = MEDIA_LINE.exec(line);

  if (!media) {
    return line;
  }

  const [, indent, alt, source] = media;
  const current = mediaOptions(line);
  const width = "width" in options ? options.width || undefined : current.width;
  const align = "align" in options ? options.align || undefined : current.align;
  const dir = "dir" in options ? options.dir || undefined : current.dir;
  const parts = [alt.split("|")[0], align, dir, width].filter(Boolean);

  return `${indent}![${parts.join("|")}](${source})`;
}

export function mediaPreview(
  line: string,
  alt: string,
  source: string,
  resolveAsset: (source: string) => string,
  /** Unset: YouTube links stay plain images. Otherwise whether we are online. */
  youtubeOnline?: boolean,
  /** Same as `youtubeOnline`, for Spotify links. */
  spotifyOnline?: boolean,
) {
  const url = attribute(resolveAsset(source));
  const folder = assetFolder(source);
  const { width, align, dir } = mediaOptions(line);
  const size = width ? ` style="width:${width}px"` : "";
  const youtube =
    youtubeOnline === undefined
      ? null
      : youtubeMedia(source, alt.split("|")[0], size, youtubeOnline);
  const embed =
    youtube ??
    (spotifyOnline === undefined
      ? null
      : spotifyMedia(source, alt.split("|")[0], size, spotifyOnline));
  const media =
    embed ??
    (folder === "videos"
      ? `<video class="md-media" src="${url}"${size} controls></video>`
      : folder === "audio"
        ? `<audio class="md-media" src="${url}" controls></audio>`
        : `<img class="md-media" src="${url}" alt="${attribute(alt.split("|")[0])}"${size}>`);

  // The handle is a drag target only; the editor rewrites the source line on release.
  const handle =
    folder === "audio" && !embed
      ? ""
      : `<span class="md-resize" aria-hidden="true"></span>`;

  return `<div dir="${dir ?? "auto"}" class="md-preview md-media-preview" style="justify-content:${blockJustify(align)}" contenteditable="false"><span class="md-media-wrap">${media}${handle}</span></div>`;
}
