/*
 * Filter engine: pure functions over listings, no DOM access.
 * Specified in docs/REFERENCE.md §6.3.
 *
 * Semantics: values selected inside one choice filter are combined with OR,
 * different filters with AND. A listing missing the filtered value fails an
 * active filter. Ranges are inclusive on both ends.
 */

import type { CategoryDef, SpecValue } from "../core/types";
import { CATEGORIES, type CategoryId } from "../data/categories";
import type { Listing } from "../data/listings";

export interface ChoiceFilter
{
	readonly kind: "choice";
	readonly key: string;
	readonly label: string;
	readonly unit?: string;
	readonly numeric: boolean;
	get(listing: Listing): SpecValue | undefined;
}

export interface RangeFilter
{
	readonly kind: "range";
	readonly key: string;
	readonly label: string;
	readonly prefix?: string;
	get(listing: Listing): number;
}

export type Filter = ChoiceFilter | RangeFilter;

export interface Range
{
	min: number | null;
	max: number | null;
}

export const SORTS = {
	relevancia: "Relevancia",
	"precio-asc": "Precio: menor a mayor",
	"precio-desc": "Precio: mayor a menor",
	recientes: "Año: más recientes",
	uso: "Menor uso",
} as const;

export type SortKey = keyof typeof SORTS;

export interface FilterState
{
	category: CategoryId | null;
	/** Selected values per choice filter key, compared as strings. */
	choices: Map<string, Set<string>>;
	ranges: Map<string, Range>;
	sort: SortKey;
}

export function emptyState(category: CategoryId | null = null): FilterState
{
	return { category, choices: new Map(), ranges: new Map(), sort: "relevancia" };
}

function specOf(listing: Listing, key: string): SpecValue | undefined
{
	return (listing.specs as Readonly<Record<string, SpecValue | undefined>>)[key];
}

/** Filters shown for a category: brand, its filterable fields, then the common ones. null means all categories. */
export function filtersFor(category: CategoryDef | undefined): readonly Filter[]
{
	const filters: Filter[] = [
		{ kind: "choice", key: "marca", label: "Marca", numeric: false, get: (l) => l.brand },
	];
	for (const field of category?.fields ?? [])
	{
		if (false === field.filterable)
		{
			continue;
		}
		filters.push({
			kind: "choice",
			key: field.key,
			label: field.label,
			...(undefined === field.unit ? {} : { unit: field.unit }),
			numeric: true === field.numeric,
			get: (l) => specOf(l, field.key),
		});
	}
	filters.push(
		{ kind: "choice", key: "condicion", label: "Condición", numeric: false, get: (l) => l.condition },
		{ kind: "range", key: "precio", label: "Precio", prefix: "US$", get: (l) => l.price },
		{ kind: "range", key: "anio", label: "Año", get: (l) => l.year },
	);
	return filters;
}

/** Every filter key that can appear in any category; used to parse URLs. */
export function allFilters(): readonly Filter[]
{
	const seen = new Map<string, Filter>();
	for (const filter of [filtersFor(undefined), ...CATEGORIES.map(filtersFor)].flat())
	{
		seen.set(filter.key, filter);
	}
	return [...seen.values()];
}

function passes(listing: Listing, filter: Filter, state: FilterState): boolean
{
	if ("choice" === filter.kind)
	{
		const selected = state.choices.get(filter.key);
		if (undefined === selected || 0 === selected.size)
		{
			return true;
		}
		const value = filter.get(listing);
		return undefined !== value && selected.has(String(value));
	}
	const range = state.ranges.get(filter.key);
	if (undefined === range)
	{
		return true;
	}
	const value = filter.get(listing);
	return (null === range.min || range.min <= value) && (null === range.max || value <= range.max);
}

/** True when the listing passes the category and every filter except `skip` (used for facet counts). */
export function matches(listing: Listing, filters: readonly Filter[], state: FilterState, skip?: string): boolean
{
	if (null !== state.category && listing.category !== state.category)
	{
		return false;
	}
	return filters.every((f) => f.key === skip || passes(listing, f, state));
}

export interface Option
{
	readonly value: string;
	readonly raw: SpecValue;
	/** Listings that would match if this value were selected, given every other active filter. */
	readonly count: number;
}

/**
 * Options of a choice filter: every value present in the category, sorted
 * numerically or alphabetically, each with its faceted count.
 */
export function optionsOf(filter: ChoiceFilter, listings: readonly Listing[], filters: readonly Filter[], state: FilterState): Option[]
{
	const counts = new Map<string, { raw: SpecValue; count: number }>();
	for (const listing of listings)
	{
		if (null !== state.category && listing.category !== state.category)
		{
			continue;
		}
		const raw = filter.get(listing);
		if (undefined === raw)
		{
			continue;
		}
		const key = String(raw);
		const entry = counts.get(key) ?? { raw, count: 0 };
		if (matches(listing, filters, state, filter.key))
		{
			entry.count += 1;
		}
		counts.set(key, entry);
	}
	const options = [...counts].map(([value, { raw, count }]) => ({ value, raw, count }));
	options.sort(filter.numeric
		? (a, b) => Number(a.raw) - Number(b.raw)
		: (a, b) => a.value.localeCompare(b.value, "es"));
	return options;
}

const COMPARATORS: Readonly<Record<SortKey, (a: Listing, b: Listing) => number>> = {
	relevancia: (a, b) => Number(true === b.featured) - Number(true === a.featured) || b.year - a.year,
	"precio-asc": (a, b) => a.price - b.price,
	"precio-desc": (a, b) => b.price - a.price,
	recientes: (a, b) => b.year - a.year || a.price - b.price,
	uso: (a, b) => a.usage - b.usage,
};

/** Listings matching the state, in the state's sort order. Array.prototype.sort is stable (ES2019), so ties keep data order. */
export function apply(listings: readonly Listing[], filters: readonly Filter[], state: FilterState): Listing[]
{
	return listings.filter((l) => matches(l, filters, state)).sort(COMPARATORS[state.sort]);
}

export function activeCount(state: FilterState): number
{
	let n = 0;
	for (const set of state.choices.values())
	{
		n += set.size;
	}
	for (const range of state.ranges.values())
	{
		n += Number(null !== range.min) + Number(null !== range.max);
	}
	return n;
}
