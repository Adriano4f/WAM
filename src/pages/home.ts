/*
 * Home page (index.html): finder, category showcase, featured listings, brands, stats.
 * Specified in docs/REFERENCE.md §8.1.
 */

import type { CategoryDef, SpecValue } from "../core/types";
import { CATEGORIES, findCategory, type CategoryId } from "../data/categories";
import { LISTINGS } from "../data/listings";
import { h, required } from "../lib/dom";
import { apply, emptyState, filtersFor, optionsOf, type ChoiceFilter, type FilterState } from "../lib/filters";
import { formatNumber, formatPrice, formatSpec } from "../lib/format";
import { serializeState } from "../lib/query";
import { card, photo, specValue } from "../ui/card";
import { initChrome } from "../ui/chrome";
import { countUp, observeReveals, spotlight } from "../ui/motion";

function brandsOf(category: string): string[]
{
	const brands = new Set<string>();
	for (const listing of LISTINGS)
	{
		if ("" === category || listing.category === category)
		{
			brands.add(listing.brand);
		}
	}
	return [...brands].sort((a, b) => a.localeCompare(b, "es"));
}

function shortLabel(category: CategoryDef | undefined, key: string, fallback: string): string
{
	return category?.fields.find((f) => f.key === key)?.short ?? fallback;
}

/** "2 y 3", "Reach, Stacker" or "3,000 a 8,000 lb": short lists are spelled out, long numeric ones become a range. */
function describeValues(values: readonly SpecValue[], unit: string | undefined, numeric: boolean): string
{
	const distinct = [...new Set(values.map(String))];
	const withUnit = (text: string): string => undefined === unit ? text : `${text} ${unit}`;
	if (!numeric)
	{
		return distinct.sort((a, b) => a.localeCompare(b, "es")).join(", ");
	}
	const numbers = distinct.map(Number).sort((a, b) => a - b);
	if (3 >= numbers.length)
	{
		const parts = numbers.map(formatNumber);
		const last = parts.pop() ?? "";
		return withUnit(0 === parts.length ? last : `${parts.join(", ")} y ${last}`);
	}
	return withUnit(`${formatNumber(numbers[0] ?? 0)} a ${formatNumber(numbers[numbers.length - 1] ?? 0)}`);
}

/**
 * SuperCarros-style search: pick a category, then one value per characteristic
 * (brand and the category's fields). Options cascade: each select only offers
 * values that still have matches, and the button shows the live result count.
 */
function initFinder(): (id: CategoryId) => void
{
	const form = required<HTMLFormElement>("#finder");
	const tabs = required("#finder-tabs", form);
	const fields = required("#finder-fields", form);
	const submit = required<HTMLButtonElement>("#finder-submit", form);
	const more = required<HTMLAnchorElement>("#finder-more", form);
	let state: FilterState = emptyState(CATEGORIES[0].id);

	const filters = (): ChoiceFilter[] => filtersFor(findCategory(state.category))
		.filter((f): f is ChoiceFilter => "choice" === f.kind && "condicion" !== f.key);

	const refresh = (): void =>
	{
		const all = filtersFor(findCategory(state.category));
		for (const filter of filters())
		{
			const select = required<HTMLSelectElement>(`select[name="${filter.key}"]`, fields);
			const selected = select.value;
			select.replaceChildren(h("option", { value: "" }, "Cualquiera"),
				...optionsOf(filter, LISTINGS, all, state).map((o) => h("option",
					{ value: o.value, selected: o.value === selected, disabled: 0 === o.count && o.value !== selected },
					`${formatSpec(filter, o.raw)} (${o.count})`)));
		}
		const n = apply(LISTINGS, all, state).length;
		submit.textContent = 1 === n ? "Ver 1 equipo" : `Ver ${formatNumber(n)} equipos`;
		submit.disabled = 0 === n;
		more.href = `catalogo${serializeState(state)}`;
	};

	const select = (id: CategoryId): void =>
	{
		state = emptyState(id);
		const category = findCategory(id);
		tabs.querySelectorAll<HTMLButtonElement>("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset["cat"] === id)));
		required<HTMLInputElement>("input[name=cat]", form).value = id;
		fields.replaceChildren(...filters().map((filter) => h("label", { class: "field" },
			h("span", {}, shortLabel(category, filter.key, filter.label)),
			h("select", { name: filter.key }))));
		refresh();
	};

	for (const category of CATEGORIES)
	{
		tabs.appendChild(h("button", { type: "button", "data-cat": category.id, "aria-pressed": "false" }, category.name));
	}
	tabs.addEventListener("click", (event) =>
	{
		const id = (event.target as Element).closest<HTMLElement>("button[data-cat]")?.dataset["cat"];
		const category = findCategory(id);
		if (undefined !== category && category.id !== state.category)
		{
			select(category.id as CategoryId);
		}
	});
	fields.addEventListener("change", (event) =>
	{
		const target = event.target as HTMLSelectElement;
		if ("" === target.value)
		{
			state.choices.delete(target.name);
		}
		else
		{
			state.choices.set(target.name, new Set([target.value]));
		}
		refresh();
	});
	form.addEventListener("submit", (event) =>
	{
		event.preventDefault();
		window.location.href = more.href;
	});
	select(state.category ?? CATEGORIES[0].id);
	return select;
}

/** Apple-style panel per category: headline, its characteristics, starting price and photo. */
function initShowcase(selectInFinder: (id: CategoryId) => void): void
{
	const list = required("#showcase");
	for (const category of CATEGORIES as readonly CategoryDef[])
	{
		const items = LISTINGS.filter((l) => l.category === category.id);
		if (0 === items.length)
		{
			continue;
		}
		const facts: Array<[string, string]> = [["Marcas", brandsOf(category.id).join(", ")]];
		for (const field of category.fields)
		{
			const values = items.map((l) => specValue(l, field.key)).filter((v): v is SpecValue => undefined !== v);
			facts.push([field.short ?? field.label, describeValues(values, field.unit, true === field.numeric)]);
		}
		const from = Math.min(...items.map((l) => l.price));
		list.appendChild(h("article", { class: "showcase reveal", style: `--tone: var(--tone-${category.id})` },
			h("div", { class: "showcase-text" },
				h("p", { class: "eyebrow" }, category.name),
				h("h2", { class: "showcase-title" }, category.headline),
				h("p", { class: "lead" }, category.tagline),
				h("dl", { class: "facts" }, ...facts.map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v)))),
				h("p", { class: "showcase-price" }, "Desde", h("strong", {}, formatPrice(from))),
				h("div", { class: "actions" },
					h("a", { class: "button", href: `catalogo?cat=${category.id}` }, `Ver ${items.length} ${category.name.toLowerCase()}`),
					h("a", { class: "link-arrow", href: "#buscar", "data-finder": category.id }, "Buscar por características"))),
			h("a", { class: "showcase-media", href: `catalogo?cat=${category.id}`, tabindex: "-1", "aria-hidden": "true" },
				photo(`cat-${category.id}`, "", "(max-width: 960px) 100vw, 600px"))));
	}
	list.addEventListener("click", (event) =>
	{
		const id = (event.target as Element).closest<HTMLElement>("[data-finder]")?.dataset["finder"];
		const category = findCategory(id);
		if (undefined !== category)
		{
			selectInFinder(category.id as CategoryId);
		}
	});
}

function initFeatured(): void
{
	const grid = required("#featured-grid");
	const featured = apply(LISTINGS, filtersFor(undefined), emptyState()).filter((l) => true === l.featured).slice(0, 6);
	featured.forEach((listing, i) =>
	{
		const el = card(listing, i);
		el.classList.add("reveal");
		grid.appendChild(el);
	});
	spotlight(grid, ".card");
}

function initBrands(): void
{
	const track = required("#brand-track");
	const names = brandsOf("");
	// The list is rendered twice so the CSS marquee (translateX -50%) loops without a gap.
	for (let pass = 0; 2 > pass; ++pass)
	{
		for (const name of names)
		{
			track.appendChild(h("li", { "aria-hidden": 1 === pass ? "true" : undefined }, name));
		}
	}
}

function initStats(): void
{
	const stats = required("#stats");
	const values: Readonly<Record<string, number>> = {
		equipos: LISTINGS.length,
		marcas: brandsOf("").length,
		categorias: CATEGORIES.length,
		ciudades: new Set(LISTINGS.map((l) => l.location)).size,
	};
	stats.querySelectorAll<HTMLElement>("[data-stat]").forEach((el) =>
	{
		el.dataset["count"] = String(values[el.dataset["stat"] ?? ""] ?? 0);
	});
	const observer = new IntersectionObserver((entries) =>
	{
		if (entries.some((e) => e.isIntersecting))
		{
			countUp(stats);
			observer.disconnect();
		}
	}, { threshold: 0.4 });
	observer.observe(stats);
}

initChrome();
initShowcase(initFinder());
initFeatured();
initBrands();
initStats();
observeReveals();
