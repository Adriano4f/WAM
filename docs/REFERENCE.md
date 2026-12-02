# WAM technical reference

This document is the specification of the WAM site. Where code and this document disagree, the disagreement is a bug; fix whichever is wrong and keep them in sync. Section numbers are cited from source file headers (`Specified in docs/REFERENCE.md §N`), so do not renumber sections without updating those headers.

Terms: *category* is a group of equipment with its own fields (forklifts); *field* is one technical characteristic of a category (capacity); *listing* is one unit for sale; *spec* is a listing's value for a field; *filter* is a UI control that restricts listings; *facet count* is the number shown next to a filter option.

## Contents

1. [Overview](#1-overview)
2. [Repository](#2-repository)
3. [Build](#3-build)
4. [Domain types](#4-domain-types)
5. [Data](#5-data)
6. [Library](#6-library)
7. [UI modules](#7-ui-modules)
8. [Pages](#8-pages)
9. [Styles](#9-styles)
10. [Accessibility](#10-accessibility)
11. [Performance](#11-performance)
12. [Deployment](#12-deployment)
13. [Procedures](#13-procedures)
14. [Known limits](#14-known-limits)

## 1. Overview

### 1.1 Scope

WAM is a read-only catalog. Visitors browse listings, filter them, open a listing's technical sheet and contact the seller. There are no accounts, no server, no database and no listing submission form. Inventory changes are commits to `src/data/listings.ts`.

Initial scope, as requested:

| Category | Id | Fields beyond the common ones | Brands in sample data |
| --- | --- | --- | --- |
| Montacargas | `montacargas` | Tipo, Capacidad (lb), Altura de elevación (m) | Clark, Crown, Hyster, Toyota, Yale |
| Camiones | `camiones` | Número de ejes | Hino, Mercedes-Benz, Toyota, Volkswagen, Volvo |
| Tractores | `tractores` | none | Deutz-Fahr, John Deere, New Holland |

Common fields of every listing: brand, model, year, condition (Nuevo/Usado), price, usage (hours or kilometres), location, summary.

Sample data: 29 listings (14 montacargas, 9 camiones, 6 tractores) in 8 cities. Forklift types: Contrabalanceado, Pallet truck, Reach, Stacker.

### 1.2 Language

| Context | Language |
| --- | --- |
| Visible site text, data values, URL parameter names | Spanish |
| Code identifiers, comments, this documentation | English |

URL parameters are Spanish (`marca`, `orden`) because visitors see and share them.

### 1.3 Number format

Every displayed number uses the decimal point and the thousands comma (`en-US`): `4,000 lb`, `10.5 m`, `US$ 24,500`, `210,000 km`. Years are never grouped (`2021`, not `2,021`). See §6.1.

### 1.4 Why TypeScript and not Rust

The site has no backend because GitHub Pages serves only static files. On the frontend, Rust would compile to WebAssembly, which must be downloaded and instantiated before it runs and reaches the DOM only through JavaScript bindings. For a page whose work is building a few dozen DOM nodes and filtering under a thousand records, that adds bytes and startup latency without saving computation. TypeScript is erased by the compiler, so the shipped code is the same JavaScript one would write by hand.

## 2. Repository

### 2.1 Layout

```
.editorconfig            indentation and line-ending rules
.github/workflows/       check.yml (pull requests), pages.yml (deploy)
docs/REFERENCE.md        this document
package.json             scripts and pinned dev dependencies
tsconfig.json            strict compiler options; type-check only (esbuild emits)
scripts/build.mjs        build and dev server (§3)
public/                  copied verbatim into dist/
  index.html             home (§8.1)
  catalogo.html          catalog (§8.2)
  equipo.html            listing detail (§8.3)
  404.html               not found (§8.4)
  creditos.html          photo credits (§8.5)
  img/eq/                equipment photos, 640 and 1280 px WebP (§5.4)
  img/equipos.svg        fallback icon sprite (§9.4)
  img/favicon.svg
src/
  core/types.ts          domain types (§4)
  data/categories.ts     categories and fields (§5.1)
  data/listings.ts       listings (§5.2)
  data/site.ts           site settings (§5.3)
  data/photos.ts         photo credits (§5.4)
  lib/format.ts          number formatting (§6.1)
  lib/dom.ts             DOM helpers (§6.2)
  lib/filters.ts         filter engine (§6.3)
  lib/query.ts           URL state (§6.4)
  ui/card.ts             listing card (§7.1)
  ui/motion.ts           animation helpers (§7.2)
  ui/chrome.ts           header, menu, footer (§7.3)
  pages/home.ts          entry point of index.html
  pages/catalog.ts       entry point of catalogo.html
  pages/detail.ts        entry point of equipo.html
  pages/credits.ts       entry point of creditos.html
  pages/basic.ts         entry point of 404.html
  styles/main.css        all styles (§9)
```

Dependency direction is strictly `pages -> ui -> lib -> data -> core`. `lib/` never touches page-specific elements; `lib/filters.ts` and `lib/query.ts` never touch the DOM at all. `dist/` and `node_modules/` are generated and ignored by git.

### 2.2 Code conventions

| Rule | Example |
| --- | --- |
| Indent with tabs (width 4); YAML uses 2 spaces because YAML forbids tabs | |
| Allman braces: every `{` of a block on its own line | `if (x)`<br>`{` |
| Braces on every block, including one-statement `if` | |
| Literal on the left of comparisons | `null === el`, `0 < n` |
| Strict equality only | `===`, never `==`, except `null == x` to test null or undefined together |
| `const` unless reassigned; never `var` | |
| No `any`; casts only at DOM and data boundaries | `as HTMLElement` after `closest()` |
| Explicit return types on exported and nested functions | `(): void =>` |
| Type-only imports marked | `import type { Listing }` |
| Double quotes, semicolons, trailing commas in multi-line literals | |
| Files: lowercase; identifiers: camelCase, PascalCase for types, UPPER_CASE for module constants | |
| Each file starts with a comment stating its role and its reference section | |
| Comments explain why, not what | |

Compiler options that enforce correctness (`tsconfig.json`): `strict`, `noUncheckedIndexedAccess` (indexing returns `T | undefined`), `exactOptionalPropertyTypes` (an optional property cannot be set to `undefined` explicitly), `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `isolatedModules`.

## 3. Build

`scripts/build.mjs`, run by `npm run build` (after `npm run check`) or `npm run dev`.

### 3.1 Production build

1. Delete `dist/` and recreate it.
2. Copy `public/` into `dist/` unchanged.
3. In `dist/404.html`, prefix every relative `href`/`src` with the site root (§3.3).
4. Bundle with esbuild:

| Option | Value | Effect |
| --- | --- | --- |
| Entry points | every `src/pages/*.ts`, plus `src/styles/main.css` | Adding a page module adds a bundle automatically. |
| Output names | `[ext]/[name]` | `src/pages/catalog.ts` becomes `dist/js/catalog.js`; CSS becomes `dist/css/main.css`. |
| `format` | `esm` | Loaded with `<script type="module">`, which is deferred by default. |
| `splitting` | `false` | Each page script is self-contained. Entry names are unhashed (the HTML references them), so a shared hashed chunk could be deleted by a deploy while a cached entry still imports it. The duplicated shared code costs about 4 KB gzip per page. |
| `minify` | `true` | |
| `target` | `es2022`, Chrome 111, Safari 16.4, Firefox 115 | Minimum supported browsers (§14). |
| `sourcemap` | only in dev | |

Output, approximate:

| File | Minified | Gzip |
| --- | --- | --- |
| `css/main.css` | 20 KB | 5.3 KB |
| `js/catalog.js` | 20 KB | 7.0 KB |
| `js/detail.js` | 15 KB | 5.3 KB |
| `js/home.js` | 15 KB | 5.1 KB |
| `js/basic.js` | 1 KB | 0.6 KB |

### 3.2 Dev server

`npm run dev` performs steps 1 to 3, then runs esbuild in watch mode (rebuilds `dist/js` and `dist/css` on every save in `src/`) and serves on `http://localhost:8080` with `Cache-Control: no-store`. HTML and images are read from `public/` directly, so editing them needs only a reload. There is no live reload; refresh the browser.

A request path resolves in this order, in `public/` first and then in `dist/`: the exact file, `<path>.html`, `<path>/index.html`. If none exists, `public/404.html` is returned with status 404, with the same root-URL rewrite as the build (§3.3), so nested missing paths keep their styles and links. This matches GitHub Pages, so `catalogo` serves `catalogo.html` both locally and in production.

### 3.3 Base path

GitHub Pages returns `404.html` for any missing URL, at whatever depth was requested, e.g. `/WAM/a/b/c`. Relative URLs in that file would then resolve under `/WAM/a/b/`. The build therefore rewrites each relative `href` and `src` of `dist/404.html` to start at the site root (`css/main.css` becomes `/WAM/css/main.css`, `./` becomes `/WAM/`). Fragments (`#main`), root-relative paths and URLs with a scheme are left alone; a `<base>` element is not used because it would also redirect `#main` to the home page. `BASE_PATH` is read from the environment (ignored by `npm run dev`, which always serves at `/`), trailing slashes are removed and one is added: unset gives `/`, `/WAM` gives `/WAM/`. The Pages workflow passes the value GitHub reports, so it stays correct with a custom domain. All other pages sit at the root and use plain relative URLs, so they work under any base path without rewriting.

## 4. Domain types

`src/core/types.ts`.

```ts
type SpecValue = string | number;
```
A spec value. Text for categorical values (`"Reach"`), number in the field's unit for measurements (`4000`, meaning 4,000 lb).

```ts
interface FieldDef
{
	key: string;          // specs key and URL parameter; lowercase ASCII, no spaces, unique within the category
	label: string;        // Spanish display label
	short?: string;       // compact label for cards, finder and showcase ("Altura"); default label
	unit?: string;        // appended after the value with one space: "lb", "m"
	numeric?: boolean;    // values are numbers: numeric option order, thousands separators
	filterable?: boolean; // false: shown in the sheet and pills but not in the filter panel; default true
}
```

```ts
interface CategoryDef
{
	id: string;           // URL value of cat=; lowercase ASCII
	name: string;         // plural, used in tabs, titles, navigation
	singular: string;     // used in card kicker and spec sheet
	tagline: string;      // one sentence under the home showcase headline
	headline: string;     // home showcase headline, e.g. "Levanta más. Gasta menos."
	icon: string;         // default symbol id in public/img/equipos.svg
	iconBy?: { field: string; map: Record<string, string> }; // per-value icon override
	usageUnit: "h" | "km";// meter shown as Horómetro (h) or Kilometraje (km)
	fields: FieldDef[];   // order is display order in panel, pills and sheet
}
```

`iconBy` example: for `montacargas`, `{ field: "tipo", map: { "Reach": "reach" } }` makes a listing whose `specs.tipo` is `"Reach"` use symbol `reach`; any other value uses `icon`. The map key is compared against `String(spec)`.

```ts
type Condition = "Nuevo" | "Usado";
```

## 5. Data

### 5.1 Categories

`src/data/categories.ts` exports `CATEGORIES`, declared `as const satisfies readonly CategoryDef[]`. `satisfies` checks the shape against `CategoryDef`; `as const` keeps every id and field key as a literal type, which the derived types need:

| Export | Definition | Value today |
| --- | --- | --- |
| `CategoryId` | union of all `id` literals | `"montacargas" \| "camiones" \| "tractores"` |
| `FieldKey<C>` | union of the field keys of category `C` | `FieldKey<"montacargas">` is `"tipo" \| "capacidad" \| "altura"`; `FieldKey<"tractores">` is `never` |
| `findCategory(id)` | lookup by id; `undefined` for null, undefined or unknown | |
| `getCategory(id)` | lookup by a known `CategoryId`; never undefined | |

Array order is display order (tabs, home finder, home showcase). The header and footer links in `public/*.html` are static and must be edited by hand when categories change (§13.2).

### 5.2 Listings

`src/data/listings.ts` exports `LISTINGS: readonly Listing[]` and `findListing(id)`.

| Property | Type | Rule |
| --- | --- | --- |
| `id` | string | Unique across all listings. Lowercase ASCII letters, digits and hyphens. Convention `brand-model-year`. Appears in `equipo?id=` and as the visible "Código del anuncio". Do not change an id once published; old links would break. |
| `category` | `CategoryId` | Determines which `specs` keys are allowed. |
| `brand` | string | Spelled exactly the same in every listing; the brand filter groups by exact string. Use the manufacturer's official spelling (`Mercedes-Benz`, `Deutz-Fahr`). |
| `model` | string | Title is `brand + " " + model`. |
| `year` | number | Model year. |
| `condition` | `"Nuevo" \| "Usado"` | `Nuevo` shows a badge on the card. |
| `price` | number | Whole units of `SITE.currency`, no separators: `24500`. |
| `usage` | number | Engine hours or kilometres per the category's `usageUnit`; `0` for new units. |
| `location` | string | City; same spelling everywhere, it is counted in the home statistics. |
| `summary` | string | One sentence. Shown on the detail page and as its meta description. |
| `specs` | object | Keys restricted to `FieldKey<category>`. Each key is optional; missing keys are hidden in the sheet and fail an active filter on that field. Numeric fields take numbers in the field's unit. |
| `featured` | boolean, optional | Featured listings appear on the home page (first 6) and rank first under "Relevancia". |

`Listing` is a distributive mapped type: TypeScript builds one object type per category and unions them, so `{ category: "camiones", specs: { capacidad: 4000 } }` is a compile error. Array order is the tie-breaker of every sort (§6.3).

### 5.3 Site settings

`src/data/site.ts`:

| Key | Meaning | Effect when empty |
| --- | --- | --- |
| `name` | Site name | |
| `whatsapp` | Number in international format, digits only, no `+`: `18095551234` | The WhatsApp button is not rendered. |
| `email` | Address | The email button is not rendered. |
| `currency` | Prefix of every price: `US$` | |

If both contact values are empty, the detail page shows "Código del anuncio: \<id\>" in place of buttons. The WhatsApp link is `https://wa.me/<number>?text=<message>` and the email link is `mailto:<email>?subject=<title>&body=<message>`, where message is "Hola, me interesa el \<title\> (\<year\>), código \<id\>.", URL-encoded.

### 5.4 Photos

`src/data/photos.ts` exports `PHOTOS: Record<key, { author, license, source }>`. A key is a listing id (photo of that listing) or `cat-<category id>` (home hero and showcase). Each key has two files in `public/img/eq/`: `<key>-640.webp` and `<key>-1280.webp`, both 3:2, center-cropped, WebP quality 72; browsers pick one through `srcset` (§7.1).

Today every photo comes from Wikimedia Commons under CC BY, CC BY-SA, CC0 or public domain. They show the brand and type of equipment, not the exact unit for sale, so the detail page labels them "Foto de referencia". The licenses require credit and a notice of changes: the detail page shows author, license and "recortada" under the photo, and `creditos.html` lists every photo with a link to its Commons page (§8.5). Replace them with photos of the real units when inventory is real (§13.1); own photos need no entry in the credits page but still need a `PHOTOS` entry (author "WAM", license "Todos los derechos reservados").

A photo must show the listing's own brand and type. A listing with no such photo on Commons has no `PHOTOS` entry and shows its category icon instead (§9.4); nothing else breaks. Today that applies to Crown RR 5700, Hyster N35ZRS, Yale NR035 (reach), Crown WP 3000, Yale MPB045 and Toyota 8HBW23 (pallet trucks); the only Crown WP photo on Commons is motion-blurred.

## 6. Library

### 6.1 Formatting (`lib/format.ts`)

All functions use one shared `Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })`.

| Function | Input | Output |
| --- | --- | --- |
| `formatNumber(n)` | `4000`, `10.5`, `1234.567` | `4,000`, `10.5`, `1,234.57` |
| `formatPrice(n)` | `24500` | `US$ 24,500` |
| `formatUsage(n, unit)` | `3200, "h"` | `3,200 h` |
| `formatSpec(field, v)` | `{unit:"lb"}, 4000` / `{}, "Reach"` | `4,000 lb` / `Reach` |

Years are converted with `String(year)`, never `formatNumber`.

### 6.2 DOM helpers (`lib/dom.ts`)

| Function | Contract |
| --- | --- |
| `h(tag, attrs, ...children)` | Creates an element. Attribute value `false` or `undefined` omits the attribute, `true` sets it empty, anything else is converted with `String`. Children: nodes are appended, strings and numbers become Text nodes, `null`/`undefined`/`false` are skipped. |
| `append(parent, children)` | Same child rules as `h`. |
| `required(selector, root?)` | `querySelector` that throws `Error("Missing element: <selector>")` when nothing matches. Used only for elements the page's static HTML guarantees, so a throw means HTML and script are out of sync. |
| `icon(id, className)` | `<svg class aria-hidden="true"><use href="img/equipos.svg#id"></svg>`. |

Security: no code path assigns `innerHTML` or parses strings as markup. Listing text is always inserted as Text nodes, so data cannot inject HTML or script.

### 6.3 Filter engine (`lib/filters.ts`)

Pure functions over `Listing[]`; no DOM, no globals besides `CATEGORIES`.

**Filter kinds**

| Kind | Fields | Meaning |
| --- | --- | --- |
| `ChoiceFilter` | `key`, `label`, `unit?`, `numeric`, `get(listing)` | A set of discrete options. |
| `RangeFilter` | `key`, `label`, `prefix?`, `get(listing)` | An inclusive numeric interval. |

**Filters per category** (`filtersFor(category)`), in display order:

1. `marca` (choice, from `brand`)
2. Each field of the category with `filterable !== false`, in declaration order (choice, from `specs[key]`)
3. `condicion` (choice, from `condition`)
4. `precio` (range, from `price`, prefix `US$`)
5. `anio` (range, from `year`)

`filtersFor(undefined)` (the "Todos" tab) returns 1, 3, 4, 5. `allFilters()` returns the union over all categories, deduplicated by key; the URL parser uses it so that a link may carry any known key.

**State**

```ts
interface FilterState
{
	category: CategoryId | null;           // null = all categories
	choices: Map<string, Set<string>>;     // filter key -> selected values, as strings
	ranges: Map<string, { min: number | null; max: number | null }>;
	sort: SortKey;
}
```

**Matching rules** (`matches`)

1. If `category` is set, the listing's category must equal it.
2. Choice filter with no selected values: passes.
3. Choice filter with selected values: passes when `String(get(listing))` is in the set (OR within a filter). A listing without that spec fails.
4. Range filter: passes when `min <= value` (if `min` set) and `value <= max` (if `max` set). Bounds are inclusive. `min > max` matches nothing.
5. A listing is shown when every filter passes (AND across filters).

Example: `marca = {Toyota, Crown}`, `tipo = {Reach}`, `precio.max = 30000` shows listings that are (Toyota or Crown) and Reach and priced at most US$ 30,000.

**Options and facet counts** (`optionsOf`): the options of a choice filter are all distinct values of that filter among listings of the current category, regardless of other filters, so options never disappear while filtering. Each option's count is the number of listings that would match with that option selected, given every *other* active filter (the filter's own selection is ignored, `skip` parameter of `matches`). Numeric options sort ascending by value; text options sort with `localeCompare(…, "es")`.

**Sorting** (`apply` uses `Array.prototype.sort`, which is stable since ES2019; ties keep data order):

| Key | Label | Order |
| --- | --- | --- |
| `relevancia` (default) | Relevancia | Featured first, then year descending |
| `precio-asc` | Precio: menor a mayor | Price ascending |
| `precio-desc` | Precio: mayor a menor | Price descending |
| `recientes` | Año: más recientes | Year descending, then price ascending |
| `uso` | Menor uso | Usage ascending (hours and kilometres are not compared across categories in a meaningful way; use within one category) |

`activeCount(state)` counts each selected choice value and each set range bound; it is the badge on the mobile "Filtros" button.

### 6.4 URL state (`lib/query.ts`)

Every catalog state has one canonical query string, so results can be bookmarked and shared.

| Parameter | Repeatable | Value | Example |
| --- | --- | --- | --- |
| `cat` | no | category id | `cat=montacargas` |
| `<choice key>` | yes | option value as string | `marca=Toyota&marca=Crown`, `capacidad=4000`, `ejes=3`, `altura=10.5` |
| `<range key>_min`, `<range key>_max` | no | number | `precio_min=10000`, `anio_max=2022` |
| `orden` | no | sort key | `orden=precio-asc` |

Parsing (`parseState`) is lenient and never throws:

| Input | Result |
| --- | --- |
| `cat` missing or unknown | All categories |
| Unknown parameter | Ignored |
| Empty value (`marca=`) | Ignored |
| Non-numeric or empty range bound | That bound is unset |
| `orden` missing or unknown | `relevancia` |
| Choice key not used by the selected category | Dropped when the catalog builds its panel (§8.2) |

Serializing (`serializeState`) writes `cat`, then choices in insertion order, then ranges, then `orden` only when not `relevancia`, and returns `""` for the default state. Values are encoded by `URLSearchParams` (space becomes `+`).

Choice values are compared as strings: `capacidad=4000` matches the number `4000`, `altura=10.5` matches `10.5`; `capacidad=4,000` matches nothing.

## 7. UI modules

### 7.1 Listing card (`ui/card.ts`)

`card(listing, index)` returns an `<a class="card">` linking to `equipo?id=<id>`:

```
.card-media [data-cat]   photo (icon if none), condition badge
.card-body
  .card-kicker           "<singular> · <year> · <location>"
  .card-title            "<brand> <model>"
  ul.specs               label over value for each set spec (short label), then Horómetro/Kilometraje
  .card-foot             price, "Ver detalles"
```

`index` sets `--i` (capped at 12) for the staggered entry animation. Helpers exported for other modules: `iconFor` (resolves `iconBy`, §4), `specValue`, `specPairs` (set specs in field order), `specList` (the labeled `ul.specs`), `usageLabel`, `title`, `detailHref`, and `photo(key, alt, sizes, eager)`, which returns `<img class="photo">` with `src` the 640 px file, `srcset` both files, the given `sizes`, `width`/`height` to reserve space, `loading="lazy"` and `decoding="async"` (or `loading="eager"` and `fetchpriority="high"` when `eager`), or `null` when the key has no photo.

### 7.2 Motion (`ui/motion.ts`)

| Function | Behavior | Reduced motion |
| --- | --- | --- |
| `observeReveals(root?)` | Adds `.is-visible` to each `.reveal` element when 12% of it enters the viewport (bottom margin −8%), once. | Adds `.is-visible` immediately. Also immediate when `IntersectionObserver` is missing. |
| `spotlight(container, selector)` | One delegated `pointermove` listener; writes pointer coordinates relative to the hovered element to `--mx`/`--my`. CSS draws a radial highlight there. | Unchanged (no movement involved). |
| `transition(update)` | Runs `update` inside `document.startViewTransition` so result changes cross-fade. | Runs `update` directly. Also direct when unsupported. |
| `countUp(root?)` | Animates each `[data-count]` from 0 to its value over 1,200 ms with ease-out cubic, formatted with thousands commas. | Writes the final value directly. |

`motionAllowed()` reads `prefers-reduced-motion: reduce` live, so changing the OS setting takes effect without reload.

### 7.3 Chrome (`ui/chrome.ts`)

`initChrome()` is called first by every page entry point:

1. Toggles `.is-scrolled` on `.site-header` when `scrollY > 8` (passive listener).
2. Mobile menu: `.nav-toggle` toggles `.nav.is-open`, `aria-expanded` and `body.no-scroll`; clicking any link inside closes it.
3. Sets `aria-current="page"` on `.nav a[data-route]` whose `data-route` equals `<body data-route>`.
4. Writes the current year into every `[data-year]`.
5. Calls `observeReveals()`.

## 8. Pages

Every page: static HTML shell in `public/`, one module script in `<head>` (deferred by `type="module"`), `<body data-route>`, skip link to `#main`, shared header and footer markup.

### 8.1 Home (`index.html`, `pages/home.ts`)

| Section | Source |
| --- | --- |
| Hero | Static HTML, centered: title, lead, "Ver catálogo" and a link to the finder, then a lineup of the three `cat-<id>` photos linking to each category (horizontal swipe below 760 px). Entrance animation by `.fade-up` with `--d` delay; the first photo loads with high priority. |
| Finder (`#buscar`) | SuperCarros-style search. A segmented control picks the category (default the first); then one select per characteristic: Marca and every filterable field of the category (montacargas: Marca, Tipo, Capacidad, Altura; camiones: Marca, Ejes; tractores: Marca). Options come from `optionsOf` with facet counts, so they cascade: choosing Toyota leaves only the types, capacities and heights Toyota has, and values with 0 matches are disabled. The button reads "Ver N equipos" live and is disabled at 0. Submit and the "Más filtros" link both go to `catalogo` + `serializeState` (§6.4), so the catalog opens with the finder selections applied. Without JavaScript the form is a plain GET to `catalogo?cat=montacargas`. |
| Statistics | Listings, distinct brands, categories, distinct locations; counted up when 40% visible. |
| Showcase | One panel per category, alternating photo side: name, `headline`, `tagline`, a facts list (Marcas, then each field: up to 3 distinct values spelled out, e.g. "2 y 3 ejes", more become a range, e.g. "3,000 a 8,000 lb"; text fields list their values), "Desde" lowest price, "Ver N <category>" and "Buscar por características", which selects that category in the finder and scrolls to it. |
| Featured | First 6 featured listings in "Relevancia" order. |
| Brand marquee | All distinct brands, alphabetical, rendered twice (second copy `aria-hidden`) and translated −50% in a loop. |
| CTA | Static HTML. |

### 8.2 Catalog (`catalogo.html`, `pages/catalog.ts`)

Initial state comes from `parseState(location.search)`. After every change, `refresh()`:

1. Updates option states: `aria-pressed` for selected, `disabled` when not selected and its facet count is 0, count text.
2. Renders active-filter chips (one per choice value, one per range: "Precio: desde US$ 10,000", "Año: hasta 2022", "Precio: US$ 10,000 a US$ 30,000") and "Limpiar todo".
3. Renders results inside a view transition; shows `#empty` when there are none.
4. Updates title, result count ("1 equipo", "n equipos"), sort select, filter-count badge, `document.title`.
5. Replaces the URL with `history.replaceState` (no history entry per click, so Back leaves the catalog).

| Interaction | Effect |
| --- | --- |
| Category tab | Sets `category` (the tab is updated in place, so keyboard focus stays on it), rebuilds the filter panel, drops choices and ranges whose keys the new category lacks. Brand, condition, price and year survive the switch. |
| Option chip | Toggles the value in its filter. |
| Range input | Applies 250 ms after the last keystroke. |
| Active chip × | Removes that value or that whole range. |
| Limpiar todo | Clears all choices and ranges; keeps category and sort. |
| Sort select | Sets `sort`. |
| "Filtros" button (below 960 px) | Opens the panel as a bottom sheet, locks page scroll and moves focus to its × button; Tab cycles inside the sheet while open. Closed by ×, the backdrop, "Ver resultados" or Escape, which return focus to "Filtros"; also closed when the viewport grows past 960 px. |

### 8.3 Detail (`equipo.html`, `pages/detail.ts`)

Reads `id` from the query and looks it up with `findListing`. Found: renders hero (photo with "Foto de referencia: <author> · <license>" credit, or the icon; breadcrumbs, title, summary, price, pills for condition, year and location, the labeled spec list, contact §5.3), the spec sheet (Categoría, Marca, Modelo, Año, Condición, each set spec, Horómetro or Kilometraje, Ubicación) and up to 3 other listings of the same category in "Relevancia" order (section omitted when there are none). Sets `document.title` and the meta description. Not found or no `id`: renders "Equipo no encontrado" with a link to the catalog; the HTTP status is 200 because the page itself exists.

### 8.4 Not found (`404.html`, `pages/basic.ts`)

Static message and link home; the script only runs `initChrome()`. GitHub Pages serves it with status 404 for any missing path (§3.3).

### 8.5 Photo credits (`creditos.html`, `pages/credits.ts`)

One card per `PHOTOS` entry, in object order: photo, name (listing title or category name), author and license, and a link to the Commons file page. Linked from every footer.

## 9. Styles

`src/styles/main.css`, one file in numbered sections: 1 tokens, 2 base, 3 layout, 4 header, 5 buttons and fields, 6 hero and finder, 7 sections, 8 showcase, 9 cards, 10 brands, 11 catalog, 12 detail, 13 footer, 14 motion, 15 responsive.

### 9.1 Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#f5f5f7` | Page background (light theme; `color-scheme: light` and `theme-color` in every HTML head match it) |
| `--surface`, `--surface-2` | `#ffffff`, `#eef0f3` | Panels, cards, inputs |
| `--glass` | white at 72% | Blurred header and search panel |
| `--fill`, `--fill-strong` | black at 4%, 8% | Ghost buttons, hovered nav links, active chips |
| `--line`, `--line-strong`, `--line-hover` | black at 8%, 14%, 30% | Borders |
| `--text`, `--text-2`, `--muted`, `--faint` | `#1d1d1f`, `#3a3a3f`, `#6e6e73`, `#a1a1a6` | Text, from primary to least important |
| `--accent`, `--accent-2` | `#d97706`, `#ea580c` | Amber to orange gradient (`--gradient`), primary buttons, accent text |
| `--tone-<category id>` | RGB triplet | Category color: montacargas amber `217 119 6`, camiones blue `2 132 199`, tractores green `22 163 74`; dark enough to read on white. Used as `rgb(var(--tone-x) / alpha)`. |
| `--radius`, `--radius-sm` | 20 px, 12 px | |
| `--ease` | `cubic-bezier(0.22, 1, 0.36, 1)` | All transitions |
| `--header-h`, `--max` | 64 px, 1200 px | Header height, content width |
| `--font` | System UI stack (SF Pro on Apple, Segoe UI on Windows, Roboto on Android) | No web font download |

Category color binds through `[data-cat="<id>"]` selectors, which set a local `--tone` on the media element, and `.card:has([data-cat="<id>"])`, which sets it on the whole card for the hover border and spotlight. Montacargas is the default tone. A new category needs one `--tone-<id>` token and both rules (§13.2).

### 9.2 Class conventions

Flat, component-prefixed names (`.card`, `.card-media`, `.card-title`); state classes with `is-`/`has-` (`.is-open`, `.is-visible`, `.has-count`); ARIA attributes as state selectors where they exist (`[aria-pressed="true"]`, `[aria-selected="true"]`). No IDs in selectors except page anchors. Script finds elements by ID or `data-*`, never by styling classes, except `.reveal`, `.card`, `.chip`, `.tab`, `.active-chip`, which are both.

### 9.3 Motion

All animations change only `transform`, `opacity` or `filter`, which the compositor runs without layout or paint. Keyframes: `fade-up` (hero entrance), `card-in` (results, staggered by `--i` × 40 ms), `pop`, `shimmer` (loading skeleton), `drift` and `float` (hero background orbs), `marquee` (brands). Cross-page navigations cross-fade with `@view-transition { navigation: auto; }` where supported. Under `prefers-reduced-motion: reduce`, every animation and transition is reduced to effectively zero duration, reveal elements are visible immediately, and the brand marquee becomes a static wrapped list without the duplicate copy.

### 9.4 Icons

`public/img/equipos.svg` is a sprite of `<symbol>` elements drawn with strokes in a shared viewBox, colored with `currentColor`, so CSS sets their color and glow. Symbols: `forklift`, `reach`, `pallet`, `stacker`, `truck2`, `truck3`, `tractor`. It is the fallback for listings without a photo (§5.4), loaded only when an icon is rendered.

### 9.5 Breakpoints

| Width | Changes |
| --- | --- |
| > 960 px | Desktop: inline navigation, filter sidebar sticky on the left, 2 to 3 column grids. |
| ≤ 960 px | Navigation in a full-screen menu behind the toggle; filters become a bottom sheet opened by "Filtros"; detail hero stacks. |
| ≤ 760 px | Single column grids, finder selects stacked and full-width button, hero lineup swipes horizontally, showcase photo above text, smaller type scale. |

## 10. Accessibility

1. Semantic landmarks (`header`, `nav` with labels, `main#main`, `footer`), one `h1` per page, headings in order.
2. Skip link "Saltar al contenido" is the first focusable element.
3. Filter options are `<button aria-pressed>` inside `<fieldset><legend>`; tabs are `role="tab"` with `aria-selected`; the result count is `aria-live="polite"` so screen readers announce result changes.
4. Every range input has an `aria-label` ("Precio mínimo"); remove buttons have "Quitar \<value\>".
5. Decorative SVGs and the duplicate marquee list are `aria-hidden`.
6. Visible focus ring on every interactive element via `:focus-visible`.
7. Text contrast on `--bg`: `--text` about 19:1, `--muted` about 7:1 (WCAG AA requires 4.5:1).
8. Reduced motion is honored in CSS and in script (§7.2, §9.3).
9. `lang="es"` on every page.

## 11. Performance

1. HTML is complete static markup; CSS is one render-blocking file of about 5 KB gzip; scripts are modules, so they never block parsing.
2. No framework, no web fonts, no third-party requests. Photos are WebP (640 px about 30 to 90 KB, 1280 px about 100 to 250 KB); `srcset`/`sizes` pick the smaller file for cards and phones, every image below the hero is `loading="lazy"`, and `width`/`height` reserve space so nothing shifts while loading.
3. Each page loads exactly one script; there is no request waterfall of chunks (§3.1).
4. Filtering scans all listings on each change: O(listings × filters), plus O(options × listings × filters) for facet counts. At 29 listings this is far below 1 ms; it stays interactive well into the thousands. Beyond roughly 5,000 listings, move data to a JSON file loaded on demand and precompute facet indexes.
5. Scroll handlers are passive; reveal uses `IntersectionObserver`; animations are compositor-only (§9.3).
6. Range inputs are debounced (250 ms).

## 12. Deployment

### 12.1 GitHub Pages

Workflow `.github/workflows/pages.yml` runs on every push to `main` and on manual dispatch:

1. Checkout, Node 20 with npm cache.
2. `actions/configure-pages` reports the site's base path (`/WAM` for `https://adriano4f.github.io/WAM/`, empty for a custom domain).
3. `npm ci`, then `npm run build` with `BASE_PATH` set to that value.
4. Upload `dist/` as the Pages artifact and deploy it.

One-time repository setting: Settings, Pages, Source: "GitHub Actions". The site URL is `https://adriano4f.github.io/WAM/`.

Workflow `.github/workflows/check.yml` runs `npm ci` and `npm run build` (type-check plus bundle) on every pull request; a failure blocks a broken merge from deploying.

### 12.2 Custom domain

Settings, Pages, Custom domain; add the DNS records GitHub lists. No code change: the workflow passes the new base path, and all other URLs are relative.

### 12.3 Caching

GitHub Pages sends `Cache-Control: max-age=600` for all files. File names do not change between deploys, so a deploy reaches returning visitors within 10 minutes. Every page script is self-contained, so a visitor holding a cached script from the previous deploy still gets a working page.

## 13. Procedures

### 13.1 Add a listing

1. Append an object to `LISTINGS` in `src/data/listings.ts` following the rules in §5.2.
2. Photo (optional): crop to 3:2 with the equipment centered, export `public/img/eq/<id>-1280.webp` (1280×853) and `<id>-640.webp` (640×427) at WebP quality about 72, and add `"<id>": { author, license, source }` to `PHOTOS` (§5.4).
3. `npm run check`. A spec key the category lacks, a missing property or a wrong type fails here.
4. `npm run dev` and open `http://localhost:8080/equipo?id=<id>`.

Filter options, counts, brand lists and statistics update automatically.

### 13.2 Add a category

Example: `excavadoras` with field `peso` (operating weight, kg).

1. `src/data/categories.ts`: add
   ```ts
   {
   	id: "excavadoras",
   	name: "Excavadoras",
   	singular: "Excavadora",
   	tagline: "Sobre orugas y sobre ruedas.",
   	headline: "Mueve tierra, no presupuesto.",
   	icon: "excavator",
   	usageUnit: "h",
   	fields: [
   		{ key: "peso", label: "Peso operativo", unit: "kg", numeric: true },
   	],
   },
   ```
2. Photos: `public/img/eq/cat-excavadoras-640.webp` and `-1280.webp` plus a `PHOTOS` entry (§5.4) for the hero lineup and showcase; and `public/img/equipos.svg`: add `<symbol id="excavator" viewBox="…">` matching the existing symbols, used for listings without a photo. Add the category to the hero lineup in `public/index.html` by hand.
3. `src/styles/main.css`: add `--tone-excavadoras: R G B;` to the tokens, and next to the existing ones a `[data-cat="excavadoras"]` rule and a `.card:has([data-cat="excavadoras"])` rule, both setting `--tone: var(--tone-excavadoras);` (§9.1).
4. `public/*.html`: add the link to the header `nav` and the footer nav in every page.
5. Add listings with `category: "excavadoras"`.
6. `npm run check`, `npm run dev`.

Tabs, finder, showcase, filters, URL keys, sheet and types derive from step 1.

### 13.3 Add a field to a category

1. Add a `FieldDef` to the category's `fields` (§4). Choose `key` carefully: it becomes a URL parameter, so it must not collide with `cat`, `orden`, `marca`, `condicion`, `precio_min`, `precio_max`, `anio_min`, `anio_max` or another category's key with a different meaning.
2. Add the value to listings' `specs`. Listings without it are valid; they are excluded only while that filter is active.
3. Set `filterable: false` for informational fields (serial number, color) that should not appear in the panel.

Example, forklift fuel: `{ key: "combustible", label: "Combustible" }`, values `"Eléctrico"`, `"Gas LP"`, `"Diésel"`.

### 13.4 Add a forklift type, brand, capacity or height

No schema change: use the new value in a listing's `specs` or `brand`. For a new forklift type with its own icon, add a symbol to the sprite and an entry to the category's `iconBy.map`.

### 13.5 Configure contact

Set `whatsapp` and/or `email` in `src/data/site.ts` (§5.3), then build.

### 13.6 Add a page

1. `public/<name>.html`, copied from an existing page; set `<body data-route="<name>">` and `<script type="module" src="js/<name>.js">`.
2. `src/pages/<name>.ts` that calls `initChrome()` first. The build picks it up automatically.

## 14. Known limits

1. Browsers: Chrome/Edge 111+, Safari 16.4+, Firefox 115+ (2023 onward). View transitions are progressive: absent in browsers without support, nothing breaks.
2. Without JavaScript, the home hero, header and footer render, but listings, filters and details do not.
3. Listings are compiled into the bundle; changing inventory requires a commit and deploy (about one minute).
4. One photo per listing; there is no gallery. Photos are reference images from Wikimedia Commons, not the units for sale (§5.4).
5. Detail pages are rendered client-side, so search engines that do not run JavaScript index only the shell. Static prerendering of `equipo/<id>.html` at build time is the planned fix if search ranking matters.
6. Prices have one currency (`SITE.currency`).
