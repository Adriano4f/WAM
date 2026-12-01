/*
 * Number and value formatting. Always decimal point and thousands comma (en-US),
 * e.g. 4,000 lb, 10.5 m, US$ 24,500.
 * Specified in docs/REFERENCE.md §6.1.
 */

import type { FieldDef, SpecValue } from "../core/types";
import { SITE } from "../data/site";

const NUMBER = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function formatNumber(n: number): string
{
	return NUMBER.format(n);
}

export function formatPrice(n: number): string
{
	return `${SITE.currency} ${formatNumber(n)}`;
}

export function formatUsage(n: number, unit: "h" | "km"): string
{
	return 0 === n ? "0 " + unit : `${formatNumber(n)} ${unit}`;
}

export function formatSpec(field: Pick<FieldDef, "unit">, value: SpecValue): string
{
	const text = "number" === typeof value ? formatNumber(value) : value;
	return undefined === field.unit ? text : `${text} ${field.unit}`;
}
