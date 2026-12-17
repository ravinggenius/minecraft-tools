import { beforeEach, describe, expect, it, vi } from "vitest";

import { isEmailVerified } from "./model";

const state = vi.hoisted(() => ({
	result: false,
	queries: [] as Array<{ sql: string; values?: ReadonlyArray<unknown> }>
}));

vi.mock("@/services/config-service/service-public", () => ({
	passwordMinLength: 12
}));

vi.mock("@/services/secret-service/service", () => ({}));

vi.mock("@/services/datastore-service/service", async () => {
	const { sql } = await import("slonik");

	return {
		pool: {
			exists: async (query: {
				sql: string;
				values?: ReadonlyArray<unknown>;
			}) => {
				state.queries.push(query);

				return state.result;
			}
		},
		sql
	};
});

describe("account model isEmailVerified", () => {
	beforeEach(() => {
		state.result = false;
		state.queries = [];
	});

	it("returns true when the account is verified", async () => {
		state.result = true;

		await expect(isEmailVerified("player@example.com")).resolves.toBe(true);

		expect(state.queries).toHaveLength(1);
		expect(state.queries[0]?.sql).toContain("FROM");
		expect(state.queries[0]?.sql).toContain("accounts");
		expect(state.queries[0]?.sql).toContain(
			"email_verified_at IS NOT NULL"
		);
		expect(state.queries[0]?.values).toContain("player@example.com");
	});

	it("returns false when the account is not verified", async () => {
		await expect(isEmailVerified("player@example.com")).resolves.toBe(
			false
		);
	});
});
