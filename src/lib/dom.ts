/*
 * Minimal DOM construction helpers.
 * Specified in docs/REFERENCE.md §6.2.
 */

type Child = Node | string | number | null | undefined | false;

/** Attribute map: `class`, `data-*`, `aria-*`, any HTML attribute; `false`/`undefined` omit it, `true` sets it empty. */
export type Attrs = Readonly<Record<string, string | number | boolean | undefined>>;

/**
 * Creates an element: h("a", { class: "card", href: "x" }, "text", child).
 * Strings become Text nodes (never parsed as HTML), so data cannot inject markup.
 */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: Child[]): HTMLElementTagNameMap[K]
{
	const el = document.createElement(tag);
	for (const [name, value] of Object.entries(attrs))
	{
		if (undefined === value || false === value)
		{
			continue;
		}
		el.setAttribute(name, true === value ? "" : String(value));
	}
	append(el, children);
	return el;
}

export function append(parent: Node, children: readonly Child[]): void
{
	for (const child of children)
	{
		if (null === child || undefined === child || false === child)
		{
			continue;
		}
		parent.appendChild("object" === typeof child ? child : document.createTextNode(String(child)));
	}
}

/** querySelector that throws when the element is missing, for elements the page's HTML guarantees. */
export function required<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T
{
	const el = root.querySelector<T>(selector);
	if (null === el)
	{
		throw new Error(`Missing element: ${selector}`);
	}
	return el;
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** <svg><use href="img/equipos.svg#id"/></svg>, an icon from the shared sprite. */
export function icon(id: string, className: string): SVGSVGElement
{
	const svg = document.createElementNS(SVG_NS, "svg");
	svg.setAttribute("class", className);
	svg.setAttribute("aria-hidden", "true");
	const use = document.createElementNS(SVG_NS, "use");
	use.setAttribute("href", `img/equipos.svg#${id}`);
	svg.appendChild(use);
	return svg;
}
