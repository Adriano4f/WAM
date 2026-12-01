/*
 * Photo credits page (creditos.html): author, license and source of every photo in PHOTOS.
 * Specified in docs/REFERENCE.md §8.5.
 */

import { findCategory } from "../data/categories";
import { findListing } from "../data/listings";
import { PHOTOS } from "../data/photos";
import { h, required } from "../lib/dom";
import { photo, title } from "../ui/card";
import { initChrome } from "../ui/chrome";
import { observeReveals } from "../ui/motion";

function nameOf(key: string): string
{
	const listing = findListing(key);
	if (undefined !== listing)
	{
		return title(listing);
	}
	return findCategory(key.replace(/^cat-/, ""))?.name ?? key;
}

initChrome();
const list = required("#credits");
for (const [key, credit] of Object.entries(PHOTOS))
{
	const name = nameOf(key);
	list.appendChild(h("article", { class: "credit reveal" },
		photo(key, name, "(max-width: 760px) 100vw, 300px"),
		h("h2", {}, name),
		h("p", {}, `${credit.author} · ${credit.license} · recortada a 3:2 y convertida a WebP`),
		h("a", { class: "link-arrow", href: credit.source, target: "_blank", rel: "noopener" }, "Ver en Wikimedia Commons")));
}
observeReveals();
