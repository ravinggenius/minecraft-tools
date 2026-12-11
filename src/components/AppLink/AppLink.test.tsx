import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import AppLink, { AppLinkHref } from "./AppLink";

describe("AppLink", () => {
	it("renders an external link in a new tab with a safe rel", () => {
		const html = renderToStaticMarkup(
			<AppLink href="https://example.com/changelog" isExternal>
				Changelog
			</AppLink>
		);

		expect(html).toContain('href="https://example.com/changelog"');
		expect(html).toContain('rel="noopener noreferrer"');
		expect(html).toContain('target="_blank"');
	});

	it.for([
		"javascript:alert(1)",
		"data:text/html,<script>alert(1)</script>",
		"vbscript:msgbox(1)"
	])("renders %j as plain text", (href) => {
		const html = renderToStaticMarkup(
			<AppLink href={href as AppLinkHref<unknown>} isExternal>
				Unsafe
			</AppLink>
		);

		expect(html).toBe("Unsafe");
	});
});
