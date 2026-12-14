import { describe, expect, it } from "vitest";
import { z } from "zod/v4";

import CodedError, { ERROR_CODE } from "./coded-error";
import { formStateFromError } from "./form-state";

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
