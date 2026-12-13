// BETLAI website build (esbuild + static prerender)
//
//   node build.mjs            -> dist/     production build, one prerendered HTML file per route (history routing)
//                                preview/  single-file-entry build with hash routing + relative paths
//                                          (opens anywhere: file://, any sub-folder, artifact hosts)
//   node build.mjs --watch    -> rebuilds dist/ on change
//
import { build, context } from "esbuild";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, renameSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const watch = process.argv.includes("--watch");
const SITE_URL = process.env.SITE_URL || "https://www.betlaigroup.com";

const common = {
  bundle: true,
  jsx: "automatic",
  loader: { ".json": "json" },
  external: ["*.woff"],
  logLevel: "warning",
  legalComments: "none",
  target: ["es2020"],
};

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

async function buildTarget({ outDir, hash }) {
  const out = join(ROOT, outDir);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, "assets"), { recursive: true });
  cpSync(join(ROOT, "public"), out, { recursive: true });

  const define = { __HASH_ROUTER__: String(hash), __SITE_URL__: JSON.stringify(SITE_URL) };

  // client bundle (hydrates the prerendered markup)
  const clientOpts = {
    ...common,
    entryPoints: [join(ROOT, "src/main.tsx")],
    outfile: join(out, "assets/app.js"),
    format: "iife",
    minify: !watch,
    sourcemap: watch,
    define: { ...define, "process.env.NODE_ENV": JSON.stringify(watch ? "development" : "production") },
  };

  // server bundle (renders each route to a string at build time)
  const serverFile = join(ROOT, `.build-${outDir}/server.mjs`);
  await build({
    ...common,
    entryPoints: [join(ROOT, "src/entry-server.tsx")],
    outfile: serverFile,
    platform: "node",
    format: "esm",
    external: ["react", "react-dom", "react-dom/server"],
    define,
    loader: { ".json": "json", ".css": "empty" },
    banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" },
  });

  let appJs = "app.js";
  let appCss = "app.css";
  if (watch && !hash) {
    const ctx = await context(clientOpts);
    await ctx.watch();
  } else {
    await build(clientOpts);
    if (!watch) {
      const hashFile = (name, ext) => {
        const src = join(out, "assets", `${name}.${ext}`);
        const h = createHash("sha256").update(readFileSync(src)).digest("hex").slice(0, 8);
        const hashed = `${name}.${h}.${ext}`;
        renameSync(src, join(out, "assets", hashed));
        return hashed;
      };
      appJs = hashFile("app", "js");
      appCss = hashFile("app", "css");
    }
  }

  const { render, ROUTES } = await import(pathToFileURL(serverFile).href + `?t=${Date.now()}`);
  const template = readFileSync(join(ROOT, "src/template.html"), "utf8");
  const base = hash ? "./" : "/";

  const pages = hash ? [ROUTES[0]] : ROUTES;
  for (const r of pages) {
    const initial = hash ? null : r.path;
    const body = hash ? "" : render(r.path);
    const canonical = SITE_URL.replace(/\/$/, "") + (r.path === "/" ? "/" : r.path);
    const html = template
      .replaceAll("%BASE%", base)
      .replaceAll("%APP_JS%", appJs)
      .replaceAll("%APP_CSS%", appCss)
      .replaceAll("%TITLE%", esc(r.title))
      .replaceAll("%DESCRIPTION%", esc(r.description))
      .replaceAll("%CANONICAL%", canonical)
      .replaceAll("%OGIMAGE%", SITE_URL.replace(/\/$/, "") + "/assets/img/og-mark.png")
      .replaceAll("%INITIAL%", initial ?? "")
      .replace("<!--APP-->", body);
    const file = hash ? join(out, "index.html") : r.path === "/" ? join(out, "index.html") : join(out, r.path.slice(1), "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }

  if (!hash) {
    // 404 page = the home shell with a not-found marker handled by the client router
    const nf = readFileSync(join(out, "index.html"), "utf8");
    writeFileSync(join(out, "404.html"), nf);
    writeFileSync(
      join(out, "sitemap.xml"),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      ROUTES.map((r) => `  <url><loc>${SITE_URL.replace(/\/$/, "")}${r.path === "/" ? "/" : r.path}</loc></url>`).join("\n") +
      `\n</urlset>\n`
    );
    writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL.replace(/\/$/, "")}/sitemap.xml\n`);
  }
  rmSync(join(ROOT, `.build-${outDir}`), { recursive: true, force: true });
  console.log(`built ${outDir}/ (${pages.length} html file${pages.length > 1 ? "s" : ""})`);
}

// the CSS imported from main.tsx is emitted next to app.js as app.css
await buildTarget({ outDir: "dist", hash: false });
if (!watch) await buildTarget({ outDir: "preview", hash: true });
