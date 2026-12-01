/*
 * FilterState <-> URL query string, so every result set has a shareable link.
 * Format: ?cat=montacargas&marca=Toyota&marca=Crown&capacidad=4000&precio_min=10000&orden=precio-asc
 * Specified in docs/REFERENCE.md §6.4.
 */

import { findCategory, type CategoryId } from "../data/categories";
import { allFilters, emptyState, SORTS, type FilterState, type SortKey } from "./filters";

function parseNumber(text: string | null): number | null
{
	if (null === text || "" === text.trim())
	{
		return null;
	}
	const n = Number(text);
	return Number.isFinite(n) ? n : null;
}

export function parseState(search: string): FilterState
{
	const params = new URLSearchParams(search);
	const category = findCategory(params.get("cat"));
	const state = emptyState(undefined === category ? null : category.id as CategoryId);
	for (const filter of allFilters())
	{
		if ("choice" === filter.kind)
		{
			const values = params.getAll(filter.key).filter((v) => "" !== v);
			if (0 < values.length)
			{
				state.choices.set(filter.key, new Set(values));
			}
			continue;
		}
		const min = parseNumber(params.get(`${filter.key}_min`));
		const max = parseNumber(params.get(`${filter.key}_max`));
		if (null !== min || null !== max)
		{
			state.ranges.set(filter.key, { min, max });
		}
	}
	const sort = params.get("orden");
	if (null !== sort && sort in SORTS)
	{
		state.sort = sort as SortKey;
	}
	return state;
}

export function serializeState(state: FilterState): string
{
	const params = new URLSearchParams();
	if (null !== state.category)
	{
		params.set("cat", state.category);
	}
	for (const [key, values] of state.choices)
	{
		for (const value of values)
		{
			params.append(key, value);
		}
	}
	for (const [key, range] of state.ranges)
	{
		if (null !== range.min)
		{
			params.set(`${key}_min`, String(range.min));
		}
		if (null !== range.max)
		{
			params.set(`${key}_max`, String(range.max));
		}
	}
	if ("relevancia" !== state.sort)
	{
		params.set("orden", state.sort);
	}
	const text = params.toString();
	return "" === text ? "" : `?${text}`;
}
