import { describe, expect, it } from "vitest";

import { feedbackFromErrorMap, messagesFrom } from "./form-feedback";

describe("messagesFrom", () => {
	it("returns non-empty strings", () => {
		expect(messagesFrom("Required")).toEqual(["Required"]);
		expect(messagesFrom("")).toEqual([]);
	});

	it("flattens nested arrays", () => {
		expect(messagesFrom(["one", ["two", ["three"]]])).toEqual([
			"one",
			"two",
			"three"
		]);
	});

	it("reads the message from error objects", () => {
		expect(messagesFrom({ message: "object error" })).toEqual([
			"object error"
		]);
	});

	it("ignores unsupported values", () => {
		expect(messagesFrom(42)).toEqual([]);
		expect(messagesFrom(undefined)).toEqual([]);
		expect(messagesFrom({ message: 42 })).toEqual([]);
	});
});

describe("feedbackFromErrorMap", () => {
	it("shows only the most recent cause with errors", () => {
		const feedback = feedbackFromErrorMap({
			onChange: "fresh",
			onSubmit: "stale"
		});

		expect(feedback).toEqual([{ message: "fresh", type: "negative" }]);
	});

	it("skips causes without messages", () => {
		const feedback = feedbackFromErrorMap({
			onChange: undefined,
			onServer: "server"
		});

		expect(feedback).toEqual([{ message: "server", type: "negative" }]);
	});

	it("deduplicates messages from the same cause", () => {
		const feedback = feedbackFromErrorMap({
			onChange: ["same", "other", "same"]
		});

		expect(feedback).toEqual([
			{ message: "same", type: "negative" },
			{ message: "other", type: "negative" }
		]);
	});

	it("uses a custom parser for each cause", () => {
		const feedback = feedbackFromErrorMap(
			{ onServer: { fields: { name: ["too-short"] } } },
			(error) => {
				const { fields } = error as {
					fields: Record<string, Array<string>>;
				};

				return Object.values(fields).flat();
			}
		);

		expect(feedback).toEqual([{ message: "too-short", type: "negative" }]);
	});

	it("returns nothing when no cause has errors", () => {
		expect(feedbackFromErrorMap({})).toEqual([]);
		expect(feedbackFromErrorMap(undefined)).toEqual([]);
	});
});
