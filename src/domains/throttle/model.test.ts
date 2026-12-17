import type { CommonQueryMethods } from "slonik";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { clear, isLocked, keysFor, recordFailure } from "./model";

const waitMock = vi.hoisted(() => vi.fn(async () => {}));

const state = vi.hoisted(() => ({
	locked: false,
	queries: [] as Array<{
		sql: string;
		values?: ReadonlyArray<unknown>;
	}>,
	results: [] as Array<{
		attempts: number;
		lockedUntil: string | null;
	}>
}));

vi.mock("node:timers/promises", () => ({
	setTimeout: waitMock
}));

vi.mock("@/services/config-service/service", () => ({
	throttle: {
		failureDelayMs: 250,
		lockoutSeconds: 900,
		maxAttempts: 5,
		windowSeconds: 900
	}
}));

vi.mock("@/services/datastore-service/service", async () => {
	const { sql } = await import("slonik");

	const pool = {
		exists: async (query: {
			sql: string;
			values?: ReadonlyArray<unknown>;
		}) => {
			state.queries.push(query);

			return state.locked;
		},
		query: async (query: {
			sql: string;
			values?: ReadonlyArray<unknown>;
		}) => {
			state.queries.push(query);

			return { rowCount: 1 };
		},
		transaction: async <T>(fn: (client: unknown) => Promise<T>) =>
			fn({
				one: async (query: {
					sql: string;
					values?: ReadonlyArray<unknown>;
				}) => {
					state.queries.push(query);

					return (
						state.results.shift() ?? {
							attempts: 1,
							lockedUntil: null
						}
					);
				}
			})
	};

	return { pool, sql };
});

describe("throttle", () => {
	beforeEach(() => {
		state.locked = false;
		state.queries = [];
		state.results = [];
		waitMock.mockReset();
		waitMock.mockResolvedValue(undefined);
	});

	it("builds normalized account and ip keys with the requested scope", () => {
		expect(keysFor("login", " Player@Example.com ", "203.0.113.7")).toEqual(
			["login:account:player@example.com", "login:ip:203.0.113.7"]
		);
	});

	it("omits the ip key when no ip is available", () => {
		expect(keysFor("login", "player@example.com")).toEqual([
			"login:account:player@example.com"
		]);
	});

	it("prefixes keys for another throttle scope", () => {
		expect(
			keysFor(
				"password-reset-request",
				" Player@Example.com ",
				"203.0.113.7"
			)
		).toEqual([
			"password-reset-request:account:player@example.com",
			"password-reset-request:ip:203.0.113.7"
		]);
	});

	it("reports a lock when an active lock row exists", async () => {
		state.locked = true;

		await expect(
			isLocked([
				"login:account:player@example.com",
				"login:ip:203.0.113.7"
			])
		).resolves.toBe(true);

		expect(state.queries[0]?.sql).toContain("throttles");
		expect(state.queries[0]?.values).toContainEqual([
			"login:account:player@example.com",
			"login:ip:203.0.113.7"
		]);
	});

	it("reports no lock when no active lock row exists", async () => {
		await expect(
			isLocked(["login:account:player@example.com"])
		).resolves.toBe(false);
	});

	it("records a failure for every key and reports when locked", async () => {
		state.results = [
			{
				attempts: 5,
				lockedUntil: new Date(Date.now() + 60_000).toJSON()
			},
			{ attempts: 2, lockedUntil: null }
		];

		await expect(
			recordFailure([
				"login:account:player@example.com",
				"login:ip:203.0.113.7"
			])
		).resolves.toBe(true);

		expect(state.queries).toHaveLength(2);
		expect(state.queries[0]?.sql).toContain("INSERT INTO");
		expect(state.queries[0]?.values).toContain(
			"login:account:player@example.com"
		);
		expect(state.queries[1]?.values).toContain("login:ip:203.0.113.7");
	});

	it("waits the configured delay after recording a failure", async () => {
		let releaseWait: () => void = () => {};

		waitMock.mockImplementationOnce(
			() =>
				new Promise<void>((resolve) => {
					releaseWait = resolve;
				})
		);

		let settled = false;

		const pending = recordFailure([
			"login:account:player@example.com"
		]).then((locked) => {
			settled = true;

			return locked;
		});

		await vi.waitFor(() => expect(waitMock).toHaveBeenCalledWith(250));
		expect(settled).toBe(false);

		releaseWait();

		await expect(pending).resolves.toBe(false);
	});

	it("does not report a lock below the threshold", async () => {
		state.results = [
			{ attempts: 1, lockedUntil: null },
			{ attempts: 1, lockedUntil: null }
		];

		await expect(
			recordFailure([
				"login:account:player@example.com",
				"login:ip:203.0.113.7"
			])
		).resolves.toBe(false);
	});

	it("clears all keys", async () => {
		await clear([
			"login:account:player@example.com",
			"login:ip:203.0.113.7"
		]);

		expect(state.queries).toHaveLength(1);
		expect(state.queries[0]?.sql).toContain("DELETE FROM throttles");
		expect(state.queries[0]?.values).toContainEqual([
			"login:account:player@example.com",
			"login:ip:203.0.113.7"
		]);
	});

	it("clears keys on a provided transaction connection", async () => {
		const query = vi.fn(async () => ({ rowCount: 1 }));

		await clear(["login:account:player@example.com"], {
			query
		} as unknown as Pick<CommonQueryMethods, "query">);

		expect(query).toHaveBeenCalledTimes(1);
		expect(state.queries).toHaveLength(0);
	});

	it("does nothing when clearing no keys", async () => {
		await clear([]);

		expect(state.queries).toHaveLength(0);
	});
});
