/*
 * Listing card and shared listing helpers.
 * Specified in docs/REFERENCE.md §7.1.
 */

import type { FieldDef, SpecValue } from "../core/types";
import { getCategory } from "../data/categories";
import type { Listing } from "../data/listings";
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

/** `index` sets the CSS custom property --i, which staggers the entry animation. */
export function card(listing: Listing, index: number): HTMLAnchorElement
{
	const category = getCategory(listing.category);
	const pills = specPairs(listing).map(({ field, value }) => h("li", {}, formatSpec(field, value)));
	pills.push(h("li", {}, formatUsage(listing.usage, category.usageUnit)));
	return h("a", { class: "card", href: detailHref(listing), style: `--i:${Math.min(index, 12)}` },
		h("div", { class: "card-media", "data-cat": listing.category },
			icon(iconFor(listing), "card-icon"),
			"Nuevo" === listing.condition ? h("span", { class: "badge" }, "Nuevo") : null,
		),
		h("div", { class: "card-body" },
			h("p", { class: "card-kicker" }, `${category.singular} · ${listing.year}`),
			h("h3", { class: "card-title" }, title(listing)),
			h("ul", { class: "pills" }, ...pills),
			h("div", { class: "card-foot" },
				h("span", { class: "price" }, formatPrice(listing.price)),
				h("span", { class: "place" }, listing.location),
			),
		),
	);
}
