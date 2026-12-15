import type { AnyFieldMeta } from "@tanstack/form-core";
import { describe, expect, it } from "vitest";

import { fieldFeedback } from "./field-feedback";

const metaFrom = (errorMap: Record<string, unknown>) =>
	({ errorMap }) as unknown as AnyFieldMeta;

describe("fieldFeedback", () => {
	it("shows only the most recent cause with errors", () => {
		const feedback = fieldFeedback(
			metaFrom({ onChange: "fresh", onSubmit: "stale" })
		);

		expect(feedback).toEqual([{ message: "fresh", type: "negative" }]);
	});

	it("skips causes without messages", () => {
		const feedback = fieldFeedback(
			metaFrom({ onChange: undefined, onServer: "server" })
		);

		expect(feedback).toEqual([{ message: "server", type: "negative" }]);
	});

	it("deduplicates messages from the same cause", () => {
		const feedback = fieldFeedback(
			metaFrom({ onChange: ["same", "other", "same"] })
		);

		expect(feedback).toEqual([
			{ message: "same", type: "negative" },
			{ message: "other", type: "negative" }
		]);
	});

	it("flattens nested errors", () => {
		const feedback = fieldFeedback(
			metaFrom({ onBlur: [["one"], ["two", ["three"]]] })
		);

		expect(feedback.map(({ message }) => message)).toEqual([
			"one",
			"two",
			"three"
		]);
	});

	it("reads the message from error objects", () => {
		const feedback = fieldFeedback(
			metaFrom({ onMount: { message: "object error" } })
		);

		expect(feedback).toEqual([
			{ message: "object error", type: "negative" }
		]);
	});

	it("ignores unsupported error values", () => {
		expect(fieldFeedback(metaFrom({ onChange: 42 }))).toEqual([]);
	});

	it("returns nothing when no cause has errors", () => {
		expect(fieldFeedback(metaFrom({}))).toEqual([]);
	});

	it("returns nothing when the field has no error map", () => {
		expect(fieldFeedback({} as AnyFieldMeta)).toEqual([]);
	});
});
