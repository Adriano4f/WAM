/*
 * Listing card and shared listing helpers.
 * Specified in docs/REFERENCE.md §7.1.
 */

import type { FieldDef, SpecValue } from "../core/types";
import { getCategory } from "../data/categories";
import type { Listing } from "../data/listings";
import { PHOTOS } from "../data/photos";
import { h, icon } from "../lib/dom";
import { formatPrice, formatSpec, formatUsage } from "../lib/format";

export function iconFor(listing: Listing): string
{
	const category = getCategory(listing.category);
	const rule = category.iconBy;
	if (undefined !== rule)
	{
		const value = specValue(listing, rule.field);
		const mapped = undefined === value ? undefined : rule.map[String(value)];
		if (undefined !== mapped)
		{
			return mapped;
		}
	}
	return category.icon;
}

export function specValue(listing: Listing, key: string): SpecValue | undefined
{
	return (listing.specs as Readonly<Record<string, SpecValue | undefined>>)[key];
}

/** Field/value pairs of the listing's category, skipping fields the listing does not set. */
export function specPairs(listing: Listing): Array<{ field: FieldDef; value: SpecValue }>
{
	const pairs: Array<{ field: FieldDef; value: SpecValue }> = [];
	for (const field of getCategory(listing.category).fields)
	{
		const value = specValue(listing, field.key);
		if (undefined !== value)
		{
			pairs.push({ field, value });
		}
	}
	return pairs;
}

export function title(listing: Listing): string
{
	return `${listing.brand} ${listing.model}`;
}

export function detailHref(listing: Listing): string
{
	return `equipo?id=${encodeURIComponent(listing.id)}`;
}

export function usageLabel(unit: "h" | "km"): string
{
	return "h" === unit ? "Horómetro" : "Kilometraje";
}

/**
 * Responsive <img> for a photo key (listing id or "cat-<id>"), or null when there is no photo.
 * `sizes` is the rendered width in CSS, as in the HTML attribute. `eager` is for the first visible image only.
 */
export function photo(key: string, alt: string, sizes: string, eager = false): HTMLImageElement | null
{
	if (undefined === PHOTOS[key])
	{
		return null;
	}
	const base = `img/eq/${key}`;
	return h("img", {
		class: "photo",
		src: `${base}-640.webp`,
		srcset: `${base}-640.webp 640w, ${base}-1280.webp 1280w`,
		sizes,
		alt,
		width: 1280,
		height: 853,
		loading: eager ? "eager" : "lazy",
		decoding: "async",
		fetchpriority: eager ? "high" : undefined,
	});
}

/** Labeled characteristics: the category's fields, then the usage meter. */
export function specList(listing: Listing, className: string): HTMLUListElement
{
	const category = getCategory(listing.category);
	const items = specPairs(listing).map(({ field, value }) =>
		h("li", {}, h("span", {}, field.short ?? field.label), formatSpec(field, value)));
	items.push(h("li", {}, h("span", {}, usageLabel(category.usageUnit)), formatUsage(listing.usage, category.usageUnit)));
	return h("ul", { class: className }, ...items);
}

/** `index` sets the CSS custom property --i, which staggers the entry animation. */
export function card(listing: Listing, index: number): HTMLAnchorElement
{
	const category = getCategory(listing.category);
	return h("a", { class: "card", href: detailHref(listing), style: `--i:${Math.min(index, 12)}` },
		h("div", { class: "card-media", "data-cat": listing.category },
			photo(listing.id, title(listing), "(max-width: 760px) 100vw, (max-width: 1200px) 50vw, 400px") ?? icon(iconFor(listing), "card-icon"),
			h("span", { class: "Nuevo" === listing.condition ? "badge" : "badge badge-muted" }, listing.condition),
		),
		h("div", { class: "card-body" },
			h("p", { class: "card-kicker" }, `${category.singular} · ${listing.year} · ${listing.location}`),
			h("h3", { class: "card-title" }, title(listing)),
			specList(listing, "specs"),
			h("div", { class: "card-foot" },
				h("span", { class: "price" }, formatPrice(listing.price)),
				h("span", { class: "card-cta" }, "Ver detalles"),
			),
		),
	);
}
