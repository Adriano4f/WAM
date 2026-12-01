/*
 * Domain types shared by data, filtering and rendering.
 * Specified in docs/REFERENCE.md §4.
 */

/** A spec value: text (e.g. "Reach") or a number in the field's unit (e.g. 4000 lb). */
export type SpecValue = string | number;

/** One technical characteristic of a category, e.g. capacity of a forklift. */
export interface FieldDef
{
	/** Query parameter and `specs` key. Lowercase ASCII, no spaces. */
	readonly key: string;
	readonly label: string;
	/** Compact label for cards and the home finder; defaults to `label`. */
	readonly short?: string;
	/** Unit appended after the formatted value, e.g. "lb", "m". */
	readonly unit?: string;
	/** True when the values are numbers: options sort numerically and get thousands separators. */
	readonly numeric?: boolean;
	/** False hides the field from the filter panel; it is still shown in the spec sheet. */
	readonly filterable?: boolean;
}

/** A group of equipment with its own set of fields, e.g. forklifts. */
export interface CategoryDef
{
	readonly id: string;
	/** Plural display name, e.g. "Montacargas". */
	readonly name: string;
	/** Singular display name, e.g. "Montacargas". */
	readonly singular: string;
	readonly tagline: string;
	/** Short marketing headline for the home showcase, e.g. "Levanta más. Gasta menos." */
	readonly headline: string;
	/** Symbol id in public/img/equipos.svg used when no rule in `iconBy` applies. */
	readonly icon: string;
	/** Optional per-value icon override: listings whose `specs[field]` equals a key use that icon. */
	readonly iconBy?: { readonly field: string; readonly map: Readonly<Record<string, string>> };
	/** Unit of the usage meter: "h" (engine hours) or "km" (odometer). */
	readonly usageUnit: "h" | "km";
	readonly fields: readonly FieldDef[];
}

export type Condition = "Nuevo" | "Usado";
