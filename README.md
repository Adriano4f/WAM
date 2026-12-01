# WAM

Static web catalog of industrial equipment for the Dominican Republic: forklifts (montacargas), trucks (camiones) and tractors (tractores). Modeled on classified sites such as SuperCarros, with faceted filters per category, shareable search URLs and a technical sheet per listing.

WAM is a temporary name. The listings in `src/data/listings.ts` are sample data.

## Stack

| Layer | Choice | Reason |
| --- | --- | --- |
| Markup | Static HTML in `public/` | Content renders before any script runs. |
| Logic | TypeScript 5.9, strict, no framework | Types are erased at build time, so there is no runtime cost. |
| Styles | One CSS file | All animation is CSS (compositor-only `transform`/`opacity`). |
| Build | esbuild 0.27 | Bundles and minifies in under 50 ms. |
| Hosting | GitHub Pages via GitHub Actions | Static files only, no server. |

Code for the first page view is about 16 KB gzip-compressed (HTML, CSS and JS), with no web fonts; the three hero photos add about 120 KB of WebP, and every other photo loads lazily.

## Commands

Requires Node.js 20 or later.

| Command | Effect |
| --- | --- |
| `npm ci` | Installs the exact dependency versions from `package-lock.json`. |
| `npm run dev` | Builds, watches `src/`, serves on `http://localhost:8080`. |
| `npm run check` | Type-checks with `tsc --noEmit`; no output on success. |
| `npm run build` | Runs `check`, then writes the production site to `dist/`. |

## Common changes

| Task | File |
| --- | --- |
| Add, edit or remove a listing | `src/data/listings.ts` |
| Add a category or a technical field | `src/data/categories.ts` (plus a `cat-<id>` photo, §5.4 of the reference) |
| Set WhatsApp, email or currency | `src/data/site.ts` |
| Change colors, radii, fonts | Tokens at the top of `src/styles/main.css` |

Step-by-step procedures are in [docs/REFERENCE.md §13](docs/REFERENCE.md#13-procedures).

## Documentation

[docs/REFERENCE.md](docs/REFERENCE.md) specifies every module, data type, URL parameter, filter rule, build step, style convention and deployment step. Each source file names the section that specifies it.

## Code style

Tabs for indentation, Allman braces, `const` by default, literal-first comparisons (`null === x`), no `any`. Enforced by `.editorconfig` and the strict `tsconfig.json`. Details in [docs/REFERENCE.md §2.2](docs/REFERENCE.md#22-code-conventions).
