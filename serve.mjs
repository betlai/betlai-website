// Minimal static server for local testing of the built site.
//   node serve.mjs dist      (history routing – every route is a real prerendered file)
//   node serve.mjs preview   (hash routing)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(join(fileURLToPath(new URL(".", import.meta.url)), process.argv[2] || "dist"));
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff": "font/woff",
  ".xml": "application/xml", ".txt": "text/plain",
};

const securityHeaders = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "content-security-policy": "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: https://betlai-admin.betlaigroup.workers.dev https://*.google-analytics.com https://*.googletagmanager.com; connect-src 'self' https://betlai-admin.betlaigroup.workers.dev https://admin.betlaigroup.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; form-action 'self'",
};

createServer(async (req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { ...securityHeaders, allow: "GET, HEAD", "content-type": "text/plain" });
      return res.end("Method Not Allowed");
    }
    const url = new URL(req.url || "/", "http://x");
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    let file = resolve(root, rel);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403, { ...securityHeaders, "content-type": "text/plain" });
      return res.end("Forbidden");
    }
    let s = await stat(file).catch(() => null);
    if (s?.isDirectory()) { file = join(file, "index.html"); s = await stat(file).catch(() => null); }
    if (!s) {
      res.writeHead(404, { ...securityHeaders, "content-type": types[".html"], "cache-control": "public, max-age=0, must-revalidate" });
      return res.end(req.method === "HEAD" ? undefined : await readFile(join(root, "404.html")).catch(() => "Not found"));
    }
    const long = /\/assets\//.test(url.pathname);
    res.writeHead(200, {
      ...securityHeaders,
      "content-type": types[extname(file)] || "application/octet-stream",
      "cache-control": long ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate",
    });
    res.end(req.method === "HEAD" ? undefined : await readFile(file));
  } catch (e) {
    res.writeHead(500, securityHeaders);
    res.end(req.method === "HEAD" ? undefined : String(e));
  }
}).listen(port, () => console.log(`BETLAI site: http://localhost:${port}  (serving ${root})`));
