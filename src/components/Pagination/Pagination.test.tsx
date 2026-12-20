import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { Query } from "../SearchForm/SearchForm.schema";

import { Pagination } from "./Pagination";

vi.mock("@/i18n/server", () => ({
	loadPageTranslations: async () => ({ t: (key: string) => key })
}));

const query = {
	conditions: { include: {}, exclude: {} },
	expand: false,
	keywords: [],
	offsets: {},
	pagination: { limit: 20, offset: 20 },
	query: "",
	ranges: [],
	view: "list"
} as unknown as Query;

const renderPagination = async () =>
	renderToStaticMarkup(
		await Pagination({
			count: 20,
			locale: "en-US",
			query,
			totalMatchingCount: BigInt(200)
		})
	);

describe("Pagination", () => {
	it("labels the navigation landmark", async () => {
		const html = await renderPagination();

		expect(html).toContain('<nav aria-label="label"');
	});

	it("marks the current page", async () => {
		const html = await renderPagination();

		expect(html).toMatch(
			/<span aria-current="page"[^>]*>page-number<\/span>/
		);
	});

	it("renders only list items inside the ordered list", async () => {
		const html = await renderPagination();

		const container = document.createElement("div");
		container.innerHTML = html;

		const list = container.querySelector("ol");
		const children = Array.from(list?.children ?? []);

		expect(children.length).toBeGreaterThan(0);
		expect(children.every((child) => child.tagName === "LI")).toBe(true);
	});

	it("places separator list items between page groups", async () => {
		const html = await renderPagination();

		const container = document.createElement("div");
		container.innerHTML = html;

		const separators = container.querySelectorAll(
			'ol > li[aria-hidden="true"]'
		);

		expect(separators).toHaveLength(1);
		expect(separators[0].textContent).toBe("glue");
	});

	it("renders the reader summary without an aria-label on the paragraph", async () => {
		const html = await renderPagination();

		expect(html).not.toMatch(/<p[^>]*aria-label/);
		expect(html).toMatch(
			/<span class="[^"]*visually-hidden[^"]*">summary\.reader<\/span>/
		);
		expect(html).toMatch(
			/<span aria-hidden="true">summary\.display<\/span>/
		);
	});
});
