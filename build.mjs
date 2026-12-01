// BETLAI website build (esbuild + static prerender)
//
//   node build.mjs            -> dist/     production build, one prerendered HTML file per route (history routing)
//                                preview/  single-file-entry build with hash routing + relative paths
//                                          (opens anywhere: file://, any sub-folder, artifact hosts)
//   node build.mjs --watch    -> rebuilds dist/ on change
//
import { build, context } from "esbuild";
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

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
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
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

  if (watch && !hash) {
    const ctx = await context(clientOpts);
    await ctx.watch();
  } else {
    await build(clientOpts);
  }

  // Calculate content hashes for immutable cache-busting (app.[hash].js and app.[hash].css)
  const jsRaw = readFileSync(join(out, "assets/app.js"));
  const cssPath = join(out, "assets/app.css");
  const cssRaw = existsSync(cssPath) ? readFileSync(cssPath) : null;

  const jsHash = createHash("sha256").update(jsRaw).digest("hex").slice(0, 8);
  const cssHash = cssRaw ? createHash("sha256").update(cssRaw).digest("hex").slice(0, 8) : jsHash;

  const jsFile = watch ? "assets/app.js" : `assets/app.${jsHash}.js`;
  const cssFile = watch ? "assets/app.css" : `assets/app.${cssHash}.css`;

  if (!watch) {
    writeFileSync(join(out, jsFile), jsRaw);
    if (cssRaw) writeFileSync(join(out, cssFile), cssRaw);
  }

  const { render, ROUTES } = await import(pathToFileURL(serverFile).href + `?t=${Date.now()}`);
  const template = readFileSync(join(ROOT, "src/template.html"), "utf8");
  const base = hash ? "./" : "/";

  // For hash router (preview build), we only render the index page
  // For standard history build, render all routes
  const pages = hash ? [ROUTES[0]] : ROUTES;
  for (const r of pages) {
    const initial = hash ? "/" : r.path;
    const body = render(r.path);
    const canonical = SITE_URL.replace(/\/$/, "") + (r.path === "/" ? "/" : r.path);
    const html = template
      .replaceAll("%BASE%", base)
      .replaceAll("%TITLE%", esc(r.title))
      .replaceAll("%DESCRIPTION%", esc(r.description))
      .replaceAll("%CANONICAL%", canonical)
      .replaceAll("%OGIMAGE%", SITE_URL.replace(/\/$/, "") + "/assets/img/og-mark.png")
      .replaceAll("%INITIAL%", initial ?? "")
      .replaceAll("%APP_JS%", jsFile)
      .replaceAll("%APP_CSS%", cssFile)
      .replace("<!--APP-->", body);
    const file = hash ? join(out, "index.html") : r.path === "/" ? join(out, "index.html") : join(out, r.path.slice(1), "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }

  if (!hash) {
    // 404 page: render /404 route if present, or generate from 404 template
    const nf404 = ROUTES.find((r) => r.path === "/404");
    if (nf404) {
      const nfBody = render("/404");
      const nfHtml = template
        .replaceAll("%BASE%", base)
        .replaceAll("%TITLE%", esc(nf404.title))
        .replaceAll("%DESCRIPTION%", esc(nf404.description))
        .replaceAll("%CANONICAL%", SITE_URL.replace(/\/$/, "") + "/404")
        .replaceAll("%OGIMAGE%", SITE_URL.replace(/\/$/, "") + "/assets/img/og-mark.png")
        .replaceAll("%INITIAL%", "/404")
        .replaceAll("%APP_JS%", jsFile)
        .replaceAll("%APP_CSS%", cssFile)
        .replace("<!--APP-->", nfBody);
      writeFileSync(join(out, "404.html"), nfHtml);
    } else {
      const nf = readFileSync(join(out, "index.html"), "utf8");
      writeFileSync(join(out, "404.html"), nf);
    }

    const publicRoutes = ROUTES.filter((r) => r.path !== "/404");
    writeFileSync(
      join(out, "sitemap.xml"),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        publicRoutes.map((r) => `  <url><loc>${SITE_URL.replace(/\/$/, "")}${r.path === "/" ? "/" : r.path}</loc></url>`).join("\n") +
        `\n</urlset>\n`
    );
    writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL.replace(/\/$/, "")}/sitemap.xml\n`);
  }
  rmSync(join(ROOT, `.build-${outDir}`), { recursive: true, force: true });
  console.log(`built ${outDir}/ (${pages.length} html file${pages.length > 1 ? "s" : ""})`);
}

await buildTarget({ outDir: "dist", hash: false });
if (!watch) await buildTarget({ outDir: "preview", hash: true });
