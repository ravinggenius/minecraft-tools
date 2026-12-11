import { describe, expect, it } from "vitest";

import { RELEASE_ATTRS } from "./schema";

const changelogSchema = RELEASE_ATTRS.shape.changelog;

const accepts = (value: string) => changelogSchema.safeParse(value).success;

describe("release changelog", () => {
	it.for(["https://example.com/changelog", "http://example.com/changelog"])(
		"accepts %j",
		(changelog) => {
			expect(accepts(changelog)).toBe(true);
		}
	);

	it("accepts null and undefined", () => {
		expect(changelogSchema.safeParse(null).success).toBe(true);
		expect(changelogSchema.safeParse(undefined).success).toBe(true);
	});

	it.for([
		"javascript:alert(1)",
		"JavaScript:alert(1)",
		" javascript:alert(1)",
		"data:text/html,<script>alert(1)</script>",
		"vbscript:msgbox(1)",
		"file:///etc/passwd",
		"/command/releases",
		"releases/1.21"
	])("rejects %j", (changelog) => {
		expect(accepts(changelog)).toBe(false);
	});
});
