import { describe, expect, it } from "vitest";

import { settleSequentially } from "./settle-sequentially";

describe(settleSequentially.name, () => {
	it("returns fulfilled results in input order", async () => {
		const results = await settleSequentially(
			[1, 2, 3],
			async (value) => value * 2
		);

		expect(results).toEqual([
			{ status: "fulfilled", value: 2 },
			{ status: "fulfilled", value: 4 },
			{ status: "fulfilled", value: 6 }
		]);
	});

	it("waits for each promise to settle before starting the next", async () => {
		let active = 0;
		let maximumActive = 0;
		const events: Array<string> = [];

		await settleSequentially([1, 2, 3], async (value) => {
			active += 1;
			maximumActive = Math.max(maximumActive, active);
			events.push(`start ${value}`);

			await Promise.resolve();

			events.push(`end ${value}`);
			active -= 1;
		});

		expect(maximumActive).toBe(1);
		expect(events).toEqual([
			"start 1",
			"end 1",
			"start 2",
			"end 2",
			"start 3",
			"end 3"
		]);
	});

	it("collects rejections and continues with the remaining values", async () => {
		const error = new Error("import failed");

		const results = await settleSequentially([1, 2, 3], async (value) => {
			if (value === 2) {
				throw error;
			}

			return value;
		});

		expect(results).toEqual([
			{ status: "fulfilled", value: 1 },
			{ status: "rejected", reason: error },
			{ status: "fulfilled", value: 3 }
		]);
	});

	it("returns an empty array when there are no values", async () => {
		expect(await settleSequentially([], async () => undefined)).toEqual([]);
	});
});
