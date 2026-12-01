/*
 * Listing detail page (equipo.html?id=<id>): spec sheet, contact, related listings.
 * Specified in docs/REFERENCE.md §8.3.
 */

import { getCategory } from "../data/categories";
import { findListing, LISTINGS, type Listing } from "../data/listings";
import { PHOTOS } from "../data/photos";
import { SITE } from "../data/site";
import { append, h, icon, required } from "../lib/dom";
import { apply, emptyState, filtersFor } from "../lib/filters";
import { formatNumber, formatPrice, formatSpec, formatUsage } from "../lib/format";
import { card, iconFor, photo, specList, specPairs, title, usageLabel } from "../ui/card";
import { initChrome } from "../ui/chrome";
import { observeReveals, spotlight } from "../ui/motion";

const root = required("#detail");

function contact(listing: Listing): HTMLElement
{
	const text = `Hola, me interesa el ${title(listing)} (${listing.year}), código ${listing.id}.`;
	const actions: HTMLElement[] = [];
	if ("" !== SITE.whatsapp)
	{
		actions.push(h("a", { class: "button", href: `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`, target: "_blank", rel: "noopener" }, "Escribir por WhatsApp"));
	}
	if ("" !== SITE.email)
	{
		actions.push(h("a", { class: "button button-ghost", href: `mailto:${SITE.email}?subject=${encodeURIComponent(title(listing))}&body=${encodeURIComponent(text)}` }, "Enviar correo"));
	}
	if (0 === actions.length)
	{
		actions.push(h("p", { class: "muted" }, `Código del anuncio: ${listing.id}`));
	}
	return h("div", { class: "actions" }, ...actions);
}

function sheet(listing: Listing): HTMLElement
{
	const category = getCategory(listing.category);
	const rows: Array<[string, string]> = [
		["Categoría", category.singular],
		["Marca", listing.brand],
		["Modelo", listing.model],
		["Año", String(listing.year)],
		["Condición", listing.condition],
		...specPairs(listing).map(({ field, value }): [string, string] => [field.label, formatSpec(field, value)]),
		[usageLabel(category.usageUnit), formatUsage(listing.usage, category.usageUnit)],
		["Ubicación", listing.location],
	];
	return h("section", { class: "section reveal", "aria-labelledby": "sheet-title" },
		h("h2", { class: "section-title", id: "sheet-title" }, "Ficha técnica"),
		h("dl", { class: "sheet" }, ...rows.map(([k, v]) => h("div", { class: "sheet-row" }, h("dt", {}, k), h("dd", {}, v)))));
}

function related(listing: Listing): HTMLElement | null
{
	const state = emptyState(listing.category);
	const others = apply(LISTINGS, filtersFor(getCategory(listing.category)), state).filter((l) => l.id !== listing.id).slice(0, 3);
	if (0 === others.length)
	{
		return null;
	}
	const grid = h("div", { class: "grid" }, ...others.map((l, i) => card(l, i)));
	spotlight(grid, ".card");
	return h("section", { class: "section reveal", "aria-labelledby": "related-title" },
		h("h2", { class: "section-title", id: "related-title" }, `Más ${getCategory(listing.category).name.toLowerCase()}`),
		grid);
}

/** Photo with its Commons credit, or the category icon when the listing has no photo. */
function media(listing: Listing): HTMLElement
{
	const credit = PHOTOS[listing.id];
	return h("figure", { class: "detail-figure" },
		h("div", { class: "detail-media", "data-cat": listing.category },
			photo(listing.id, title(listing), "(max-width: 960px) 100vw, 640px", true) ?? icon(iconFor(listing), "detail-icon")),
		undefined === credit ? null : h("figcaption", { class: "photo-credit" },
			"Foto de referencia: ",
			h("a", { href: credit.source, target: "_blank", rel: "noopener" }, credit.author),
			` · ${credit.license} · recortada`));
}

function render(listing: Listing): void
{
	const category = getCategory(listing.category);
	document.title = `${title(listing)} · WAM`;
	document.querySelector('meta[name="description"]')?.setAttribute("content", listing.summary);
	root.replaceChildren();
	append(root, [
		h("section", { class: "detail-hero" },
			media(listing),
			h("div", { class: "detail-info" },
				h("nav", { class: "crumbs", "aria-label": "Ruta" },
					h("a", { href: "catalogo" }, "Catálogo"), " / ",
					h("a", { href: `catalogo?cat=${category.id}` }, category.name)),
				h("h1", { class: "detail-title" }, title(listing)),
				h("p", { class: "lead" }, listing.summary),
				h("p", { class: "detail-price" }, formatPrice(listing.price)),
				h("ul", { class: "pills" },
					h("li", {}, listing.condition),
					h("li", {}, String(listing.year)),
					h("li", {}, listing.location)),
				specList(listing, "specs specs-lg"),
				contact(listing))),
		sheet(listing),
		related(listing),
	]);
	observeReveals(root);
}

function renderMissing(): void
{
	document.title = "Equipo no encontrado · WAM";
	root.replaceChildren(h("section", { class: "missing" },
		h("h1", { class: "detail-title" }, "Equipo no encontrado"),
		h("p", { class: "lead" }, `El anuncio no existe o ya fue vendido. Hay ${formatNumber(LISTINGS.length)} equipos disponibles.`),
		h("a", { class: "button", href: "catalogo" }, "Ver catálogo")));
}

initChrome();
const listing = findListing(new URLSearchParams(window.location.search).get("id"));
if (undefined === listing)
{
	renderMissing();
}
else
{
	render(listing);
}
