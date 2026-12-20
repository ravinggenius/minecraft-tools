import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import Icon from "./Icon";

describe("Icon", () => {
	it("exposes a labelled icon as an image", () => {
		const html = renderToStaticMarkup(
			<Icon aria-label="Menu" className="icon" code="box" />
		);

		expect(html).toContain('role="img"');
		expect(html).toContain('aria-label="Menu"');
	});

	it("does not expose an unlabelled icon as an image", () => {
		const html = renderToStaticMarkup(<Icon className="icon" code="box" />);

		expect(html).not.toContain('role="img"');
	});

	it("supports hiding decorative icons from assistive technology", () => {
		const html = renderToStaticMarkup(
			<Icon aria-hidden className="icon" code="cross" />
		);

		expect(html).toContain('aria-hidden="true"');
		expect(html).not.toContain('role="img"');
	});
});
