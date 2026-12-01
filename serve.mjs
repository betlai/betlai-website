// Production-ready static server for BETLAI website
//   node serve.mjs dist      (history routing – pre-rendered static routes)
//   node serve.mjs preview   (hash routing)
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join, extname, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)), process.argv[2] || "dist");
const port = Number(process.env.PORT || 4173);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
};

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self'; connect-src 'self' https:;",
};

createServer(async (req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { ...SECURITY_HEADERS, "content-type": "text/plain", Allow: "GET, HEAD" });
      return res.end("Method Not Allowed");
    }

    const url = new URL(req.url, "http://localhost");
    let decodedPath;
    try {
      decodedPath = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400, { ...SECURITY_HEADERS, "content-type": "text/plain" });
      return res.end("Bad Request");
    }

    const normalizedPath = normalize(decodedPath);
    let targetFile = resolve(root, "." + normalizedPath);

    // Path traversal defense: ensure resolved file is inside the root directory
    if (!targetFile.startsWith(root)) {
      res.writeHead(403, { ...SECURITY_HEADERS, "content-type": "text/plain" });
      return res.end("Forbidden");
    }

    let fileStat = await stat(targetFile).catch(() => null);
    if (fileStat?.isDirectory()) {
      targetFile = join(targetFile, "index.html");
      fileStat = await stat(targetFile).catch(() => null);
    }

    if (!fileStat || !fileStat.isFile()) {
      const notFoundFile = join(root, "404.html");
      const nfStat = await stat(notFoundFile).catch(() => null);
      if (nfStat?.isFile()) {
        res.writeHead(404, { ...SECURITY_HEADERS, "content-type": MIME_TYPES[".html"], "cache-control": "no-cache" });
        if (req.method === "HEAD") return res.end();
        return createReadStream(notFoundFile).pipe(res);
      }
      res.writeHead(404, { ...SECURITY_HEADERS, "content-type": "text/plain" });
      return res.end("Not Found");
    }

    const ext = extname(targetFile).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    // Immutable 1-year cache only for hashed assets and fonts; revalidate html/root files
    const isImmutableAsset =
      /\/assets\/(fonts\/|img\/|icons\/|scene3d\/)/.test(normalizedPath) ||
      /\.(?:[a-f0-9]{8,})\.(?:js|css)$/i.test(targetFile) ||
      /-[a-f0-9]{8,}\.(?:js|css)$/i.test(targetFile);

    const cacheControl = isImmutableAsset
      ? "public, max-age=31536000, immutable"
      : "public, max-age=0, must-revalidate";

    res.writeHead(200, {
      ...SECURITY_HEADERS,
      "content-type": contentType,
      "content-length": fileStat.size,
      "cache-control": cacheControl,
    });

    if (req.method === "HEAD") return res.end();
    const stream = createReadStream(targetFile);
    stream.on("error", () => {
      if (!res.headersSent) res.writeHead(500, { ...SECURITY_HEADERS, "content-type": "text/plain" });
      res.end("Internal Server Error");
    });
    stream.pipe(res);
  } catch (err) {
    console.error("Static server error:", err);
    if (!res.headersSent) {
      res.writeHead(500, { ...SECURITY_HEADERS, "content-type": "text/plain" });
    }
    res.end("Internal Server Error");
  }
}).listen(port, () => console.log(`BETLAI site: http://localhost:${port} (serving ${root})`));
