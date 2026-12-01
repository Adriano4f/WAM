/*
 * Build: bundles and minifies src/pages/*.ts and src/styles/main.css with esbuild,
 * copies public/ verbatim, and writes everything to dist/.
 *   node scripts/build.mjs           one production build
 *   node scripts/build.mjs --serve   rebuild on change + local server on http://localhost:8080
 *   BASE_PATH=/WAM node scripts/build.mjs   site root prefixed to relative URLs of 404.html (default "/")
 * Specified in docs/REFERENCE.md §3.
 */

import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
const serve = process.argv.includes("--serve");

const pages = (await readdir(join(ROOT, "src/pages")))
	.filter((f) => f.endsWith(".ts"))
	.map((f) => join(ROOT, "src/pages", f));

const options = {
	entryPoints: [...pages, join(ROOT, "src/styles/main.css")],
	outdir: DIST,
	entryNames: "[ext]/[name]",
	bundle: true,
	minify: true,
	sourcemap: serve,
	target: ["es2022", "chrome111", "safari16.4", "firefox115"],
	format: "esm",
	// No code splitting: each page is one self-contained file, so a cached entry can never import a chunk a later deploy removed.
	splitting: false,
	logLevel: "info",
};

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
await cp(join(ROOT, "public"), DIST, { recursive: true });

// GitHub Pages serves 404.html at any missing path (e.g. /WAM/a/b), where relative
// URLs would break. Prefix them with the site root; fragments (#main) and absolute URLs stay.
// The dev server always mounts the site at "/", so BASE_PATH applies to production builds only.
const BASE = serve ? "/" : `${(process.env.BASE_PATH ?? "").replace(/\/+$/, "")}/`;
const rootUrls = (html) => html.replace(/\b(href|src)="(?![#/]|[a-z][a-z0-9+.-]*:)(?:\.\/)?([^"]*)"/g, `$1="${BASE}$2"`);
const notFound = join(DIST, "404.html");
await writeFile(notFound, rootUrls(await readFile(notFound, "utf8")));

if (!serve)
{
	await esbuild.build(options);
	process.exit(0);
}

const ctx = await esbuild.context(options);
await ctx.watch();

const TYPES = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".svg": "image/svg+xml",
	".json": "application/json",
	".map": "application/json",
	".png": "image/png",
	".ico": "image/x-icon",
};

async function isFile(path)
{
	try
	{
		return (await stat(path)).isFile();
	}
	catch
	{
		return false;
	}
}

// Same resolution order as GitHub Pages: exact file, then <path>.html, then <path>/index.html, else 404.html.
// public/ is read directly (not from the copy in dist/) so HTML edits show on reload without a rebuild.
async function resolve(urlPath)
{
	const clean = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, "");
	for (const dir of [join(ROOT, "public"), DIST])
	{
		const base = join(dir, clean);
		for (const candidate of [base, `${base}.html`, join(base, "index.html")])
		{
			if (await isFile(candidate))
			{
				return { path: candidate, status: 200 };
			}
		}
	}
	return { path: join(ROOT, "public", "404.html"), status: 404 };
}

createServer(async (req, res) =>
{
	try
	{
		const { path, status } = await resolve(new URL(req.url ?? "/", "http://x").pathname);
		res.writeHead(status, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream", "Cache-Control": "no-store" });
		res.end(404 === status ? rootUrls(await readFile(path, "utf8")) : await readFile(path));
	}
	catch (error)
	{
		res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
		res.end(String(error));
	}
}).listen(8080, () => console.log("Serving on http://localhost:8080"));
