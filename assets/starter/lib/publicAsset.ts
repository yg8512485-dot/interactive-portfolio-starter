export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Map root-relative public files to the configured static hosting subdirectory. */
export function publicAsset(path: string): string {
  return path.startsWith("/") && !path.startsWith("//") ? BASE_PATH + path : path;
}
