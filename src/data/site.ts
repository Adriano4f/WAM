/*
 * Site-wide settings. Empty contact values hide the corresponding buttons.
 * Specified in docs/REFERENCE.md §5.3.
 */

export const SITE = {
	name: "WAM",
	/** International format without "+" or spaces, e.g. "18095551234". */
	whatsapp: "",
	email: "",
	currency: "US$",
} as const;
