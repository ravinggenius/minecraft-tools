import { describe, expect, it } from "vitest";
import { z } from "zod/v4";

import CodedError, { ERROR_CODE } from "./coded-error";
import { formStateFromError, formStateFromIssues } from "./form-state";

describe("formStateFromIssues", () => {
	it("maps nested issue paths to TanStack field names", () => {
		const state = formStateFromIssues(
			[
				{ path: ["platforms", 0, "id"], message: "Required" },
				{ path: ["account", "email"], message: "Invalid" }
			],
			{ name: "platform" }
		);

		expect(state.errorMap.onServer).toEqual({
			form: undefined,
			fields: {
				"account.email": ["Invalid"],
				"platforms[0].id": ["Required"]
			}
		});
	});

	it("keeps pathless issues at the form level", () => {
		const state = formStateFromIssues(
			[{ path: [], message: "Not allowed" }],
			{}
		);

		expect(state.errorMap.onServer).toEqual({
			form: "Not allowed",
			fields: {}
		});
	});

	it("combines multiple issues for the same field", () => {
		const state = formStateFromIssues(
			[
				{ path: ["name"], message: "Required" },
				{ path: ["name"], message: "Too short" }
			],
			{}
		);

		expect(state.errorMap.onServer?.fields).toEqual({
			name: ["Required", "Too short"]
		});
	});

	it("keeps multiple pathless issues at the form level", () => {
		const state = formStateFromIssues(
			[
				{ path: [], message: "Not allowed" },
				{ path: [], message: "Still not allowed" }
			],
			{}
		);

		expect(state.errorMap.onServer?.form).toEqual([
			"Not allowed",
			"Still not allowed"
		]);
	});
});

describe("formStateFromError", () => {
	it("maps coded errors to their serialisable form", () => {
		const error = new CodedError(ERROR_CODE.DUPLICATE_ENTRY, {
			path: ["platforms", 2, "name"]
		});

		expect(formStateFromError(error)).toEqual({
			code: ERROR_CODE.DUPLICATE_ENTRY,
			name: "CodedError",
			path: ["platforms", 2, "name"]
		});
	});

	it("maps coded errors without a path", () => {
		const error = new CodedError(ERROR_CODE.CREDENTIALS_INVALID);

		expect(formStateFromError(error)).toEqual({
			code: ERROR_CODE.CREDENTIALS_INVALID,
			name: "CodedError",
			path: undefined
		});
	});

	it("maps Zod errors to their issues", () => {
		const result = z
			.object({ name: z.string().min(2, "too-short") })
			.safeParse({ name: "" });

		if (result.success) throw new Error("expected a Zod error");

		expect(formStateFromError(result.error)).toEqual({
			issues: result.error.issues
		});
	});

	it("rethrows unknown errors", () => {
		const error = new Error("boom");

		expect(() => formStateFromError(error)).toThrow(error);
	});
});
