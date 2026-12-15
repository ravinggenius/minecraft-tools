import { describe, expect, it } from "vitest";
import { z } from "zod/v4";

import CodedError, { ERROR_CODE } from "./coded-error";
import { formStateFromError, validateFormData } from "./form-state";

const formData = (entries: Record<string, string>) => {
	const data = new FormData();

	for (const [key, value] of Object.entries(entries)) {
		data.set(key, value);
	}

	return data;
};

describe("validateFormData", () => {
	it("returns the schema's parsed and transformed output", async () => {
		const schema = z.object({
			count: z.coerce.number().int(),
			name: z.string().trim()
		});

		const result = await validateFormData(
			schema,
			formData({ count: "2", name: "  platform  " })
		);

		expect(result).toMatchObject({
			success: true,
			data: { count: 2, name: "platform" }
		});
	});

	it("removes blank values before validating", async () => {
		const schema = z.object({
			id: z.uuid().optional(),
			name: z.string()
		});

		const result = await validateFormData(
			schema,
			formData({ id: "", name: "platform" })
		);

		expect(result).toMatchObject({
			success: true,
			data: { name: "platform" }
		});
	});

	it("returns field errors using bracket notation", async () => {
		const schema = z.object({
			platforms: z.array(z.object({ id: z.uuid() }))
		});

		const result = await validateFormData(
			schema,
			formData({ "platforms[0].id": "" })
		);

		expect(result.success).toBe(false);

		if (result.success) return;

		expect(result.state.errorMap.onServer?.fields).toEqual({
			"platforms[0].id": expect.any(Array)
		});
	});

	it("returns pathless issues as form errors", async () => {
		const schema = z
			.object({ name: z.string() })
			.refine(() => false, "not-allowed");

		const result = await validateFormData(
			schema,
			formData({ name: "platform" })
		);

		expect(result.success).toBe(false);

		if (result.success) return;

		expect(result.state.errorMap.onServer?.form).toEqual("not-allowed");
	});
});

describe("formStateFromError", () => {
	it("maps nested Zod issue paths to TanStack field names", () => {
		const result = z
			.object({
				account: z.object({ email: z.string().min(1, "Invalid") }),
				platforms: z.array(
					z.object({ id: z.string().min(1, "Required") })
				)
			})
			.safeParse({ account: { email: "" }, platforms: [{ id: "" }] });

		if (result.success) throw new Error("expected a Zod error");

		const state = formStateFromError(result.error, { name: "platform" });

		expect(state.errorMap.onServer).toEqual({
			form: undefined,
			fields: {
				"account.email": ["Invalid"],
				"platforms[0].id": ["Required"]
			}
		});
	});

	it("keeps pathless Zod issues at the form level", () => {
		const result = z
			.object({ name: z.string() })
			.refine(() => false, "Not allowed")
			.safeParse({ name: "platform" });

		if (result.success) throw new Error("expected a Zod error");

		const state = formStateFromError(result.error, {});

		expect(state.errorMap.onServer).toEqual({
			form: "Not allowed",
			fields: {}
		});
	});

	it("combines multiple Zod issues for the same field", () => {
		const result = z
			.object({
				name: z
					.string()
					.min(3, "Too short")
					.regex(/^\d+$/, "Not numeric")
			})
			.safeParse({ name: "ab" });

		if (result.success) throw new Error("expected a Zod error");

		const state = formStateFromError(result.error, {});

		expect(state.errorMap.onServer?.fields).toEqual({
			name: ["Too short", "Not numeric"]
		});
	});

	it("keeps multiple pathless Zod issues at the form level", () => {
		const result = z
			.object({ name: z.string() })
			.refine(() => false, "Not allowed")
			.refine(() => false, "Still not allowed")
			.safeParse({ name: "platform" });

		if (result.success) throw new Error("expected a Zod error");

		const state = formStateFromError(result.error, {});

		expect(state.errorMap.onServer?.form).toEqual([
			"Not allowed",
			"Still not allowed"
		]);
	});

	it("maps coded errors with a path to a field", () => {
		const error = new CodedError(ERROR_CODE.DUPLICATE_ENTRY, {
			path: ["platforms", 2, "name"]
		});

		expect(formStateFromError(error, { name: "platform" })).toEqual({
			values: { name: "platform" },
			errors: [],
			errorMap: {
				onServer: {
					form: undefined,
					fields: { "platforms[2].name": ["duplicate-entry"] }
				}
			}
		});
	});

	it("maps coded errors without a path to the form", () => {
		const error = new CodedError(ERROR_CODE.CREDENTIALS_INVALID);

		expect(formStateFromError(error, {})).toEqual({
			values: {},
			errors: ["credentials-invalid"],
			errorMap: {
				onServer: {
					form: "credentials-invalid",
					fields: {}
				}
			}
		});
	});

	it("maps Zod errors to field errors", () => {
		const result = z
			.object({ name: z.string().min(2, "too-short") })
			.safeParse({ name: "" });

		if (result.success) throw new Error("expected a Zod error");

		expect(formStateFromError(result.error, { name: "" })).toEqual({
			values: { name: "" },
			errors: [],
			errorMap: {
				onServer: {
					form: undefined,
					fields: { name: ["too-short"] }
				}
			}
		});
	});

	it("rethrows unknown errors", () => {
		const error = new Error("boom");

		expect(() => formStateFromError(error, {})).toThrow(error);
	});
});
