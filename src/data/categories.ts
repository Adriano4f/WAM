/*
 * Category definitions. Adding a category or a field is a data-only change:
 * the filter panel, URL state, spec sheet and type checks derive from this list.
 * Specified in docs/REFERENCE.md §5.
 */

import type { CategoryDef } from "../core/types";

export const CATEGORIES = [
	{
		id: "montacargas",
		name: "Montacargas",
		singular: "Montacargas",
		tagline: "Contrabalanceados, reach, apiladores y transpaletas.",
		headline: "Levanta más. Gasta menos.",
		icon: "forklift",
		iconBy: {
			field: "tipo",
			map: { "Reach": "reach", "Pallet truck": "pallet", "Stacker": "stacker" },
		},
		usageUnit: "h",
		fields: [
			{ key: "tipo", label: "Tipo" },
			{ key: "capacidad", label: "Capacidad", unit: "lb", numeric: true },
			{ key: "altura", label: "Altura de elevación", short: "Altura", unit: "m", numeric: true },
		],
	},
	{
		id: "camiones",
		name: "Camiones",
		singular: "Camión",
		tagline: "Carga liviana y pesada, de 2 y 3 ejes.",
		headline: "Tu carga, siempre a tiempo.",
		icon: "truck2",
		iconBy: {
			field: "ejes",
			map: { "3": "truck3" },
		},
		usageUnit: "km",
		fields: [
			{ key: "ejes", label: "Número de ejes", short: "Ejes", unit: "ejes", numeric: true },
		],
	},
	{
		id: "tractores",
		name: "Tractores",
		singular: "Tractor",
		tagline: "Agrícolas para campo, caña y arroz.",
		headline: "Más campo en cada hora.",
		icon: "tractor",
		usageUnit: "h",
		fields: [],
	},
] as const satisfies readonly CategoryDef[];

/** Union of the literal ids above: "montacargas" | "camiones" | "tractores". */
export type CategoryId = (typeof CATEGORIES)[number]["id"];

type CategoryOf<C extends CategoryId> = Extract<(typeof CATEGORIES)[number], { readonly id: C }>;

/** Union of the field keys declared for category C, e.g. "tipo" | "capacidad" | "altura". */
export type FieldKey<C extends CategoryId> = CategoryOf<C>["fields"][number] extends { readonly key: infer K } ? K & string : never;

const BY_ID: ReadonlyMap<string, CategoryDef> = new Map(CATEGORIES.map((c) => [c.id, c]));

export function findCategory(id: string | null | undefined): CategoryDef | undefined
{
	return null == id ? undefined : BY_ID.get(id);
}

export function getCategory(id: CategoryId): CategoryDef
{
	return BY_ID.get(id) as CategoryDef;
}
