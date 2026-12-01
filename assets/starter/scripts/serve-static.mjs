/**
 * Zero-dependency static server for the `out/` bundle.
 *
 * Purpose: prove that the exported site works on a plain file host before it is
 * uploaded to a static host. It deliberately mimics object-storage behaviour:
 *
 *   - `/foo/` resolves to `/foo/index.html`
 *   - unknown paths fall back to `404.html` with a real 404 status
 *   - `Range: bytes=...` returns `206 Partial Content` so video seeking works
 *     (object storage does this too; `python -m http.server` does not)
 *
 * Usage: node scripts/serve-static.mjs [port]
 */
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, "..", "out");
const PORT = Number(process.argv[2] || process.env.PORT || 3112);
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".glb": "model/gltf-binary",
  ".webm": "video/webm",
  ".woff2": "font/woff2",
};

/** Resolve a request path to a file on disk, or null when it escapes ROOT. */
async function resolveFile(urlPath) {
  let clean;
  try {
    clean = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  if (BASE_PATH && clean !== BASE_PATH && !clean.startsWith(BASE_PATH + "/")) return null;
  clean = clean.slice(BASE_PATH.length) || "/";
  const rel = normalize(clean).replace(/^([/\\])+/, "");
  if (rel.startsWith("..") || rel.includes(`..${sep}`)) return null;

  const candidates = [];
  const abs = join(ROOT, rel);
  if (clean.endsWith("/") || rel === "") {
    candidates.push(join(abs, "index.html"));
  } else {
    candidates.push(abs);
    candidates.push(join(abs, "index.html"));
    candidates.push(`${abs}.html`);
  }

  for (const file of candidates) {
    try {
      const info = await stat(file);
      if (info.isFile()) return { file, info };
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  if (body) res.end(body);
  else res.end();
}

const server = createServer(async (req, res) => {
  const method = req.method || "GET";
  if (method !== "GET" && method !== "HEAD") {
    return send(res, 405, { Allow: "GET, HEAD" }, "Method Not Allowed");
  }

  const hit = await resolveFile(req.url || "/");
  if (!hit) {
    let body = "404 Not Found";
    let type = "text/plain; charset=utf-8";
    try {
      const notFound = join(ROOT, "404.html");
      const info = await stat(notFound);
      if (info.isFile()) {
        body = (await import("node:fs")).readFileSync(notFound);
        type = MIME[".html"];
      }
    } catch {
      /* keep the plain-text body */
    }
    return send(res, 404, { "Content-Type": type }, method === "HEAD" ? null : body);
  }

  const { file, info } = hit;
  const type = MIME[extname(file).toLowerCase()] || "application/octet-stream";
  const baseHeaders = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": file.includes(`${sep}_next${sep}`)
      ? "public, max-age=31536000, immutable"
      : "public, max-age=300",
  };

  const range = req.headers.range;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (match) {
      const size = info.size;
      let start = match[1] === "" ? NaN : Number(match[1]);
      let end = match[2] === "" ? NaN : Number(match[2]);
      if (Number.isNaN(start)) {
        // suffix form: bytes=-500 -> last 500 bytes
        start = Math.max(0, size - end);
        end = size - 1;
      } else if (Number.isNaN(end)) {
        end = size - 1;
      }
      if (start > end || start >= size) {
        return send(res, 416, { "Content-Range": `bytes */${size}` }, null);
      }
      end = Math.min(end, size - 1);
      res.writeHead(206, {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": end - start + 1,
      });
      if (method === "HEAD") return res.end();
      return createReadStream(file, { start, end }).pipe(res);
    }
  }

  res.writeHead(200, { ...baseHeaders, "Content-Length": info.size });
  if (method === "HEAD") return res.end();
  createReadStream(file).pipe(res);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`static bundle  ->  http://127.0.0.1:${PORT}/`);
  console.log(`root: ${ROOT}`);
});
