/*
 * Page chrome shared by every page: header state, mobile menu, footer year.
 * Specified in docs/REFERENCE.md §7.3.
 */

import { observeReveals } from "./motion";

export function initChrome(): void
{
	const header = document.querySelector<HTMLElement>(".site-header");
	if (null !== header)
	{
		const sync = (): void =>
		{
			header.classList.toggle("is-scrolled", 8 < window.scrollY);
		};
		sync();
		window.addEventListener("scroll", sync, { passive: true });
	}

	const toggle = document.querySelector<HTMLButtonElement>(".nav-toggle");
	const nav = document.querySelector<HTMLElement>(".nav");
	if (null !== toggle && null !== nav)
	{
		toggle.addEventListener("click", () =>
		{
			const open = nav.classList.toggle("is-open");
			toggle.setAttribute("aria-expanded", String(open));
			document.body.classList.toggle("no-scroll", open);
		});
		nav.addEventListener("click", (event) =>
		{
			if ((event.target as Element).closest("a"))
			{
				nav.classList.remove("is-open");
				toggle.setAttribute("aria-expanded", "false");
				document.body.classList.remove("no-scroll");
			}
		});
	}

	const route = document.body.dataset["route"];
	document.querySelectorAll<HTMLAnchorElement>(".nav a[data-route]").forEach((a) =>
	{
		if (a.dataset["route"] === route)
		{
			a.setAttribute("aria-current", "page");
		}
	});

	document.querySelectorAll("[data-year]").forEach((el) =>
	{
		el.textContent = String(new Date().getFullYear());
	});

	observeReveals();
}
