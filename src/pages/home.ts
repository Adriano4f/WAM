/*
 * Home page (index.html): quick search, category tiles, featured listings, brands, stats.
 * Specified in docs/REFERENCE.md §8.1.
 */

import { CATEGORIES } from "../data/categories";
import { LISTINGS } from "../data/listings";
import { h, icon, required } from "../lib/dom";
import { apply, emptyState, filtersFor } from "../lib/filters";
import { card } from "../ui/card";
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

function initQuickSearch(): void
{
	const form = required<HTMLFormElement>("#quick-search");
	const cat = required<HTMLSelectElement>("select[name=cat]", form);
	const brand = required<HTMLSelectElement>("select[name=marca]", form);

	for (const category of CATEGORIES)
	{
		cat.appendChild(h("option", { value: category.id }, category.name));
	}

	const fillBrands = (): void =>
	{
		const keep = brand.value;
		brand.replaceChildren(h("option", { value: "" }, "Todas las marcas"));
		for (const name of brandsOf(cat.value))
		{
			brand.appendChild(h("option", { value: name, selected: name === keep }, name));
		}
	};
	fillBrands();
	cat.addEventListener("change", fillBrands);

	// Empty selects would produce "?cat=&marca="; drop them so URLs stay clean.
	form.addEventListener("formdata", (event) =>
	{
		for (const [key, value] of [...event.formData])
		{
			if ("" === value)
			{
				event.formData.delete(key);
			}
		}
	});
}

function initCategories(): void
{
	const grid = required("#category-grid");
	CATEGORIES.forEach((category, i) =>
	{
		const count = LISTINGS.filter((l) => l.category === category.id).length;
		grid.appendChild(h("a", { class: "tile reveal", href: `catalogo?cat=${category.id}`, style: `--i:${i}` },
			h("div", { class: "tile-media", "data-cat": category.id }, icon(category.icon, "tile-icon")),
			h("div", { class: "tile-body" },
				h("h3", {}, category.name),
				h("p", {}, category.tagline),
				h("span", { class: "tile-link" }, `Ver ${count} equipos`),
			),
		));
	});
	spotlight(grid, ".tile");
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
initQuickSearch();
initCategories();
initFeatured();
initBrands();
initStats();
observeReveals();
