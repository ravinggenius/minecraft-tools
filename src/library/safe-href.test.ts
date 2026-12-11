import { describe, expect, it } from "vitest";

import { isSafeHref } from "./safe-href";

describe("isSafeHref", () => {
	it.for([
		"https://example.com/changelog",
		"http://example.com/changelog",
		"//example.com/changelog",
		"/command/releases",
		"/command/releases#versions",
		"releases/1.21",
		"#versions",
		""
	])("accepts %j", (href) => {
		expect(isSafeHref(href)).toBe(true);
	});

	it.for([
		"javascript:alert(1)",
		"JavaScript:alert(1)",
		" javascript:alert(1)",
		"java\tscript:alert(1)",
		"data:text/html,<script>alert(1)</script>",
		"vbscript:msgbox(1)",
		"file:///etc/passwd",
		"blob:https://example.com/uuid"
	])("rejects %j", (href) => {
		expect(isSafeHref(href)).toBe(false);
	});
});
