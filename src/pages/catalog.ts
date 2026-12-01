/*
 * Catalog page (catalogo.html): category tabs, faceted filters, sorting, results.
 * State lives in the URL query (lib/query.ts); every change rewrites it with
 * history.replaceState, so a reload or a shared link shows the same results.
 * Specified in docs/REFERENCE.md §8.2.
 */

import { CATEGORIES, findCategory, type CategoryId } from "../data/categories";
import { LISTINGS } from "../data/listings";
import { h, required } from "../lib/dom";
import { formatNumber, formatSpec } from "../lib/format";
import { activeCount, apply, emptyState, filtersFor, optionsOf, SORTS, type ChoiceFilter, type Filter, type FilterState, type RangeFilter, type SortKey } from "../lib/filters";
import { parseState, serializeState } from "../lib/query";
import { card } from "../ui/card";
import { initChrome } from "../ui/chrome";
import { spotlight, transition } from "../ui/motion";

const tabs = required("#tabs");
const groups = required("#filter-groups");
const panel = required("#filters");
const grid = required("#results");
const empty = required("#empty");
const count = required("#result-count");
const heading = required("#catalog-title");
const active = required("#active-filters");
const sort = required<HTMLSelectElement>("#sort");
const toggle = required<HTMLButtonElement>("#filters-toggle");

let state: FilterState = parseState(window.location.search);
let filters: readonly Filter[] = [];

/** Chip buttons by filter key, then by option value; rebuilt with the panel. */
const chips = new Map<string, Map<string, HTMLButtonElement>>();
const ranges = new Map<string, { min: HTMLInputElement; max: HTMLInputElement }>();

/** Drops selections for keys the current category does not have (e.g. capacidad after leaving Montacargas). */
function prune(): void
{
	const keys = new Set(filters.map((f) => f.key));
	for (const key of [...state.choices.keys()])
	{
		if (!keys.has(key))
		{
			state.choices.delete(key);
		}
	}
	for (const key of [...state.ranges.keys()])
	{
		if (!keys.has(key))
		{
			state.ranges.delete(key);
		}
	}
}

function renderTabs(): void
{
	const entries: Array<{ id: CategoryId | null; name: string; n: number }> = [
		{ id: null, name: "Todos", n: LISTINGS.length },
		...CATEGORIES.map((c) => ({ id: c.id, name: c.name, n: LISTINGS.filter((l) => l.category === c.id).length })),
	];
	tabs.replaceChildren(...entries.map((e) => h("button",
		{ type: "button", class: "tab", role: "tab", "data-cat": e.id ?? "" },
		e.name, h("span", { class: "tab-count" }, e.n))));
	syncTabs();
}

/** Updates the selected tab in place, so a focused tab keeps focus. */
function syncTabs(): void
{
	tabs.querySelectorAll<HTMLElement>(".tab").forEach((tab) =>
	{
		tab.setAttribute("aria-selected", String((tab.dataset["cat"] ?? "") === (state.category ?? "")));
	});
}

function choiceGroup(filter: ChoiceFilter): HTMLFieldSetElement
{
	const byValue = new Map<string, HTMLButtonElement>();
	const list = h("div", { class: "chips" });
	for (const option of optionsOf(filter, LISTINGS, filters, state))
	{
		const text = "number" === typeof option.raw ? formatSpec(filter, option.raw) : option.value;
		const button = h("button", { type: "button", class: "chip", "data-key": filter.key, "data-value": option.value },
			text, h("span", { class: "chip-count" }, option.count));
		byValue.set(option.value, button);
		list.appendChild(button);
	}
	chips.set(filter.key, byValue);
	return h("fieldset", { class: "group" }, h("legend", {}, filter.label), list);
}

function rangeGroup(filter: RangeFilter): HTMLFieldSetElement
{
	const current = state.ranges.get(filter.key);
	const input = (bound: "min" | "max"): HTMLInputElement => h("input", {
		type: "number",
		inputmode: "numeric",
		min: 0,
		class: "range-input",
		"data-key": filter.key,
		"data-bound": bound,
		placeholder: "min" === bound ? "Mínimo" : "Máximo",
		"aria-label": `${filter.label} ${"min" === bound ? "mínimo" : "máximo"}`,
		value: current?.[bound] ?? undefined,
	});
	const min = input("min");
	const max = input("max");
	ranges.set(filter.key, { min, max });
	return h("fieldset", { class: "group" },
		h("legend", {}, undefined === filter.prefix ? filter.label : `${filter.label} (${filter.prefix})`),
		h("div", { class: "range" }, min, h("span", { class: "range-sep", "aria-hidden": "true" }, "a"), max));
}

function buildPanel(): void
{
	filters = filtersFor(findCategory(state.category));
	prune();
	chips.clear();
	ranges.clear();
	groups.replaceChildren(...filters.map((f) => "choice" === f.kind ? choiceGroup(f) : rangeGroup(f)));
}

function updateChips(): void
{
	for (const filter of filters)
	{
		if ("choice" !== filter.kind)
		{
			continue;
		}
		const selected = state.choices.get(filter.key);
		const buttons = chips.get(filter.key);
		for (const option of optionsOf(filter, LISTINGS, filters, state))
		{
			const button = buttons?.get(option.value);
			if (undefined === button)
			{
				continue;
			}
			const on = true === selected?.has(option.value);
			button.setAttribute("aria-pressed", String(on));
			button.disabled = !on && 0 === option.count;
			(button.lastElementChild as HTMLElement).textContent = String(option.count);
		}
	}
}

function labelOf(key: string, value: string): string
{
	const filter = filters.find((f) => f.key === key);
	if (undefined === filter || "choice" !== filter.kind || !filter.numeric)
	{
		return value;
	}
	return formatSpec(filter, Number(value));
}

function renderActive(): void
{
	const items: HTMLElement[] = [];
	for (const [key, values] of state.choices)
	{
		for (const value of values)
		{
			items.push(h("button", { type: "button", class: "active-chip", "data-key": key, "data-value": value, "aria-label": `Quitar ${value}` },
				labelOf(key, value), h("span", { "aria-hidden": "true" }, "×")));
		}
	}
	for (const [key, range] of state.ranges)
	{
		const filter = filters.find((f): f is RangeFilter => "range" === f.kind && f.key === key);
		const label = filter?.label ?? key;
		const prefix = filter?.prefix;
		const show = (n: number): string => undefined === prefix ? String(n) : `${prefix} ${formatNumber(n)}`;
		const text = null === range.max ? `${label}: desde ${show(range.min ?? 0)}`
			: null === range.min ? `${label}: hasta ${show(range.max)}`
			: `${label}: ${show(range.min)} a ${show(range.max)}`;
		items.push(h("button", { type: "button", class: "active-chip", "data-key": key, "data-range": "1", "aria-label": `Quitar ${label}` },
			text, h("span", { "aria-hidden": "true" }, "×")));
	}
	if (0 < items.length)
	{
		items.push(h("button", { type: "button", class: "link-button", id: "clear-filters" }, "Limpiar todo"));
	}
	active.replaceChildren(...items);
}

function renderResults(): void
{
	const results = apply(LISTINGS, filters, state);
	const category = findCategory(state.category);
	heading.textContent = undefined === category ? "Todos los equipos" : category.name;
	count.textContent = `${results.length} ${1 === results.length ? "equipo" : "equipos"}`;
	transition(() =>
	{
		grid.replaceChildren(...results.map(card));
		empty.hidden = 0 !== results.length;
	});
}

function refresh(): void
{
	updateChips();
	renderActive();
	renderResults();
	const n = activeCount(state);
	toggle.dataset["count"] = String(n);
	toggle.classList.toggle("has-count", 0 < n);
	sort.value = state.sort;
	document.title = `${heading.textContent} · WAM`;
	window.history.replaceState(null, "", `${window.location.pathname}${serializeState(state)}`);
}

function setCategory(id: CategoryId | null): void
{
	if (id === state.category)
	{
		return;
	}
	state.category = id;
	syncTabs();
	buildPanel();
	refresh();
}

function toggleChoice(key: string, value: string): void
{
	const set = state.choices.get(key) ?? new Set<string>();
	if (!set.delete(value))
	{
		set.add(value);
	}
	if (0 === set.size)
	{
		state.choices.delete(key);
	}
	else
	{
		state.choices.set(key, set);
	}
	refresh();
}

function readRange(key: string): void
{
	const inputs = ranges.get(key);
	if (undefined === inputs)
	{
		return;
	}
	const read = (el: HTMLInputElement): number | null => "" === el.value || !Number.isFinite(el.valueAsNumber) ? null : el.valueAsNumber;
	const min = read(inputs.min);
	const max = read(inputs.max);
	if (null === min && null === max)
	{
		state.ranges.delete(key);
	}
	else
	{
		state.ranges.set(key, { min, max });
	}
	refresh();
}

function clearAll(): void
{
	const keep = state.sort;
	state = emptyState(state.category);
	state.sort = keep;
	for (const { min, max } of ranges.values())
	{
		min.value = "";
		max.value = "";
	}
	refresh();
}

function panelOpen(): boolean
{
	return panel.classList.contains("is-open");
}

/** Opening moves focus into the sheet; closing returns it to the "Filtros" button unless `moveFocus` is false. */
function setPanelOpen(open: boolean, moveFocus = true): void
{
	if (open === panelOpen())
	{
		return;
	}
	panel.classList.toggle("is-open", open);
	toggle.setAttribute("aria-expanded", String(open));
	document.body.classList.toggle("no-scroll", open);
	if (moveFocus)
	{
		(open ? required<HTMLButtonElement>(".filters-head [data-close-filters]", panel) : toggle).focus();
	}
}

/** While the sheet is open, Tab and Shift+Tab cycle through its controls only. */
function trapFocus(event: KeyboardEvent): void
{
	const focusable = [...panel.querySelectorAll<HTMLElement>(".filters-sheet button:not(:disabled), .filters-sheet input")];
	const first = focusable[0];
	const last = focusable[focusable.length - 1];
	if (undefined === first || undefined === last)
	{
		return;
	}
	if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement)))
	{
		event.preventDefault();
		last.focus();
	}
	else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement)))
	{
		event.preventDefault();
		first.focus();
	}
}

function bindEvents(): void
{
	tabs.addEventListener("click", (event) =>
	{
		const tab = (event.target as Element).closest<HTMLElement>(".tab");
		if (null !== tab)
		{
			setCategory((findCategory(tab.dataset["cat"])?.id ?? null) as CategoryId | null);
		}
	});

	groups.addEventListener("click", (event) =>
	{
		const chip = (event.target as Element).closest<HTMLButtonElement>(".chip");
		if (null !== chip && undefined !== chip.dataset["key"] && undefined !== chip.dataset["value"])
		{
			toggleChoice(chip.dataset["key"], chip.dataset["value"]);
		}
	});

	// Debounced: one refresh 250 ms after the last keystroke instead of one per key.
	let timer = 0;
	groups.addEventListener("input", (event) =>
	{
		const key = (event.target as HTMLElement).dataset["key"];
		if (undefined === key)
		{
			return;
		}
		window.clearTimeout(timer);
		timer = window.setTimeout(() => readRange(key), 250);
	});

	active.addEventListener("click", (event) =>
	{
		const target = event.target as Element;
		if (null !== target.closest("#clear-filters"))
		{
			clearAll();
			return;
		}
		const chip = target.closest<HTMLElement>(".active-chip");
		const key = chip?.dataset["key"];
		if (undefined === chip || null === chip || undefined === key)
		{
			return;
		}
		if (undefined !== chip.dataset["range"])
		{
			state.ranges.delete(key);
			const inputs = ranges.get(key);
			if (undefined !== inputs)
			{
				inputs.min.value = "";
				inputs.max.value = "";
			}
			refresh();
			return;
		}
		const value = chip.dataset["value"];
		if (undefined !== value)
		{
			toggleChoice(key, value);
		}
	});

	sort.addEventListener("change", () =>
	{
		state.sort = sort.value as SortKey;
		refresh();
	});

	toggle.addEventListener("click", () => setPanelOpen(!panelOpen()));
	// The sheet only exists in the mobile layout; widening the window turns it back into the sidebar.
	const sheetLayout = window.matchMedia("(max-width: 960px)");
	sheetLayout.addEventListener("change", () =>
	{
		if (!sheetLayout.matches)
		{
			setPanelOpen(false, false);
		}
	});
	panel.addEventListener("click", (event) =>
	{
		if (null !== (event.target as Element).closest("[data-close-filters]"))
		{
			setPanelOpen(false);
		}
	});
	document.addEventListener("keydown", (event) =>
	{
		if ("Escape" === event.key)
		{
			setPanelOpen(false);
		}
		else if ("Tab" === event.key && panelOpen())
		{
			trapFocus(event);
		}
	});
}

function init(): void
{
	initChrome();
	for (const [key, label] of Object.entries(SORTS))
	{
		sort.appendChild(h("option", { value: key }, label));
	}
	renderTabs();
	buildPanel();
	bindEvents();
	spotlight(grid, ".card");
	refresh();
}

init();
