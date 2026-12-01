/*
 * Animation helpers. All of them respect prefers-reduced-motion.
 * Specified in docs/REFERENCE.md §7.2.
 */

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

export function motionAllowed(): boolean
{
	return !reduce.matches;
}

/**
 * Adds .is-visible to each .reveal element the first time it enters the viewport.
 * IntersectionObserver callbacks run off the scroll path, so scrolling never waits on script.
 */
export function observeReveals(root: ParentNode = document): void
{
	const targets = root.querySelectorAll<HTMLElement>(".reveal:not(.is-visible)");
	if (!motionAllowed() || !("IntersectionObserver" in window))
	{
		targets.forEach((el) => el.classList.add("is-visible"));
		return;
	}
	const observer = new IntersectionObserver((entries) =>
	{
		for (const entry of entries)
		{
			if (entry.isIntersecting)
			{
				entry.target.classList.add("is-visible");
				observer.unobserve(entry.target);
			}
		}
	}, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
	targets.forEach((el) => observer.observe(el));
}

/**
 * Pointer-following highlight: writes the pointer position inside the hovered
 * `selector` element to --mx/--my, which CSS uses as a radial-gradient centre.
 * One delegated listener per container.
 */
export function spotlight(container: HTMLElement, selector: string): void
{
	container.addEventListener("pointermove", (event) =>
	{
		const target = (event.target as Element).closest<HTMLElement>(selector);
		if (null === target)
		{
			return;
		}
		const box = target.getBoundingClientRect();
		target.style.setProperty("--mx", `${event.clientX - box.left}px`);
		target.style.setProperty("--my", `${event.clientY - box.top}px`);
	});
}

/** Runs `update` inside a View Transition when supported, so DOM changes cross-fade. */
export function transition(update: () => void): void
{
	if (motionAllowed() && "startViewTransition" in document)
	{
		// A transition is skipped (and `ready` rejects) when another one, e.g. a page navigation, is active; the update still runs.
		document.startViewTransition(update).ready.catch(() => undefined);
		return;
	}
	update();
}

/** Counts [data-count] elements from 0 to their value with an ease-out curve. */
export function countUp(root: ParentNode = document): void
{
	const nodes = root.querySelectorAll<HTMLElement>("[data-count]");
	const format = new Intl.NumberFormat("en-US");
	nodes.forEach((el) =>
	{
		const target = Number(el.dataset["count"]);
		if (!motionAllowed())
		{
			el.textContent = format.format(target);
			return;
		}
		const start = performance.now();
		const duration = 1200;
		const step = (now: number): void =>
		{
			const t = Math.min(1, (now - start) / duration);
			const eased = 1 - Math.pow(1 - t, 3);
			el.textContent = format.format(Math.round(target * eased));
			if (1 > t)
			{
				requestAnimationFrame(step);
			}
		};
		requestAnimationFrame(step);
	});
}
