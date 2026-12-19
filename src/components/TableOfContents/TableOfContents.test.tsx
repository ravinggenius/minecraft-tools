import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import TableOfContents, { TableOfContentsEntry } from "./TableOfContents";

vi.mock("@/i18n/server", () => ({
	loadPageTranslations: async () => ({ t: (key: string) => key })
}));

describe("TableOfContents", () => {
	it("renders a named navigation landmark with the supplied className", async () => {
		const element = await TableOfContents({
			className: "toc",
			description: "Browse the docs",
			entries: [
				{
					href: "/en-US/compendium" as TableOfContentsEntry["href"],
					text: "Compendium"
				}
			],
			locale: "en-US"
		});

		const html = renderToStaticMarkup(element);

		expect(html).toContain('<nav aria-label="label" class="toc">');
		expect(html).toContain("Compendium");
	});
});
