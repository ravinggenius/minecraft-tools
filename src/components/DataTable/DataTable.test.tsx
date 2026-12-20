import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import DataTable, { Field } from "./DataTable";

vi.mock("@/i18n/server", () => ({
	loadPageTranslations: async () => ({ t: (key: string) => key })
}));

const records = [
	{
		id: "00000000-0000-0000-0000-000000000000",
		name: "Bowfin"
	}
];

describe("DataTable", () => {
	it("labels the scroll region and associates headers with cells", async () => {
		const element = await DataTable({
			caption: "Records",
			children: [
				<Field fieldPath="name" key="name" label="Name" />,
				<Field
					fieldPath="name"
					header
					key="name-header"
					label="Name (header)"
				/>
			],
			locale: "en-US",
			records
		});

		const html = renderToStaticMarkup(element);

		expect(html).toContain('aria-label="scroll-region"');
		expect(html).toMatch(/<th scope="col"[^>]*>Name<\/th>/);
		expect(html).toMatch(/<th scope="col"[^>]*>Name \(header\)<\/th>/);
		expect(html).toMatch(/<th scope="row"[^>]*>Bowfin<\/th>/);
	});
});
