import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import Card from "./Card";

vi.mock("@/i18n/server", () => ({
	loadPageTranslations: async () => ({ t: (key: string) => key })
}));

describe("Card", () => {
	it("defaults the title to a level three heading", async () => {
		const html = renderToStaticMarkup(
			await Card({
				children: "Body",
				locale: "en-US",
				title: "Title",
				variant: "flat"
			})
		);

		expect(html).toMatch(/<h3[^>]*>Title<\/h3>/);
		expect(html).not.toMatch(/<h2/);
	});

	it("renders the configured heading level", async () => {
		const html = renderToStaticMarkup(
			await Card({
				children: "Body",
				headingLevel: 2,
				locale: "en-US",
				title: "Title",
				variant: "flat"
			})
		);

		expect(html).toMatch(/<h2[^>]*>Title<\/h2>/);
	});

	it("renders the edition as a badge instead of a landmark", async () => {
		const html = renderToStaticMarkup(
			await Card({
				children: "Body",
				edition: "java",
				locale: "en-US",
				variant: "flat"
			})
		);

		expect(html).not.toContain("<aside");
		expect(html).toMatch(
			/<span[^>]*data-edition="java"[^>]*>edition<\/span>/
		);
	});
});
