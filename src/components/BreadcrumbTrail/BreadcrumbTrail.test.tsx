import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { Crumb } from "@/library/breadcrumbs";

import BreadcrumbTrail from "./BreadcrumbTrail";

vi.mock("@/i18n/client", () => ({
	useTranslation: () => ({
		t: (key: string) => (key === "label" ? "Breadcrumb" : key)
	})
}));

const crumbs: Array<Crumb> = [
	{
		href: "/en-US" as Crumb["href"],
		label: "Home",
		name: "locale",
		value: "en-US"
	},
	{
		href: "/en-US/about" as Crumb["href"],
		label: "About",
		name: "about",
		value: "about"
	}
];

describe("BreadcrumbTrail", () => {
	it("renders a named landmark with a nested list per hierarchy level", () => {
		const html = renderToStaticMarkup(<BreadcrumbTrail {...{ crumbs }} />);

		expect(html).toContain('<nav aria-label="Breadcrumb"');
		expect(html.match(/<ol/g)).toHaveLength(crumbs.length);
		expect(html.match(/<li/g)).toHaveLength(crumbs.length);
		expect(html).toMatch(/data-name="locale"[^>]*><a[^>]*>Home<\/a><ol/);
	});

	it("marks the terminal crumb as the current page", () => {
		const html = renderToStaticMarkup(<BreadcrumbTrail {...{ crumbs }} />);

		expect(html).toMatch(
			/<span aria-current="page" class="[^"]*leaf-label-terminal[^"]*">About<\/span>/
		);
	});

	it("renders nothing when there are no crumbs", () => {
		const html = renderToStaticMarkup(<BreadcrumbTrail crumbs={[]} />);

		expect(html).toBe("");
	});
});
