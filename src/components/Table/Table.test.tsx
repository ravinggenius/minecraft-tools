import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import Table, { TBody, TD, TH, THead, TR } from "./Table";

describe("Table", () => {
	it("makes the scroll wrapper keyboard-focusable and named", () => {
		const html = renderToStaticMarkup(
			<Table label="Scrollable table">
				<THead>
					<TR>
						<TH scope="col">Name</TH>
					</TR>
				</THead>

				<TBody>
					<TR>
						<TD>Bowfin</TD>
					</TR>
				</TBody>
			</Table>
		);

		expect(html).toContain('tabindex="0"');
		expect(html).toContain('role="region"');
		expect(html).toContain('aria-label="Scrollable table"');
		expect(html).toMatch(/<th scope="col"[^>]*>Name<\/th>/);
	});
});
