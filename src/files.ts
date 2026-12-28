import type { HostLink } from "bloodterm";

// Files that a line names, such as src/app.ts:12:5, "my file.md" or ./run.sh. The terminal finds web addresses itself.
const WORD = /"[^"]+"(?::\d+){0,2}|'[^']+'(?::\d+){0,2}|[^\s"'`<>()[\]{}]+/gu;
const PARTS = /^(["']?)(.+?)\1(?::(\d+))?(?::(\d+))?$/u;
export interface NamedFile { path: string; line?: number; column?: number }

const looksLikeFile = (path: string, line?: string): boolean =>
  !path.startsWith("~") && (!/^[a-z][a-z\d+.-]*:/iu.test(path) || /^[a-z]:[\\/]/iu.test(path)) &&
  (/[^\\/][\\/]|[\\/][^\\/]/u.test(path) || /^[\w.-]*[\w-]\.[a-z][\w-]*$/iu.test(path) || line !== undefined && /[a-z]/iu.test(path));

export function findFiles(text: string): HostLink[] {
  const found: HostLink[] = [];
  for (const { 0: word, index } of text.matchAll(WORD)) {
    const name = word.replace(/[.,;:!?]+$/u, "");
    if (fileOf(name)) found.push({ from: index, to: index + name.length, uri: name });
  }
  return found;
}

/** The file that a link names, or null for a web address. */
export function fileOf(name: string): NamedFile | null {
  const [, , path, line, column] = PARTS.exec(name) ?? [];
  if (!path || !looksLikeFile(path, line)) return null;
  return { path, ...(line && { line: Number(line) }), ...(column && { column: Number(column) }) };
}

/** The folder that a shell reports, `file://host/home/me`. */
export function folderOf(address: string): string | undefined {
  try {
    const url = new URL(address);
    return url.protocol === "file:" ? decodeURIComponent(url.pathname).replace(/^\/([a-z]:\/)/iu, "$1") : undefined;
  } catch { return undefined; }
}
