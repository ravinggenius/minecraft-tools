import { beforeEach, describe, expect, it, vi } from "vitest";

import { reset } from "./model";

const state = vi.hoisted(() => ({
	account: { id: "9b7a6a2e-5cf0-4c2b-a0b8-4b9f2f5c1d3a" } as {
		id: string;
	} | null,
	queries: [] as Array<{ sql: string; values?: ReadonlyArray<unknown> }>
}));

const secretMock = vi.hoisted(() => ({
	hash: vi.fn(async (password: string) => `hash:${password}`)
}));

vi.mock("@/services/config-service/service", () => ({
	sessionAssistancePasswordResetExpiryMinutes: 30
}));

vi.mock("@/services/secret-service/service", () => secretMock);

vi.mock("@/services/datastore-service/service", async () => {
	const { sql } = await import("slonik");

	const transaction = {
		maybeOne: async (query: {
			sql: string;
			values?: ReadonlyArray<unknown>;
		}) => {
			state.queries.push(query);

			return state.account;
		},
		query: async (query: {
			sql: string;
			values?: ReadonlyArray<unknown>;
		}) => {
			state.queries.push(query);

			return { rowCount: 1 };
		}
	};

	return {
		pool: {
			transaction: async <T>(fn: (client: typeof transaction) => T) =>
				fn(transaction)
		},
		sql
	};
});

const attrs = {
	email: "player@example.com",
	nonce: "reset-nonce",
	password: "StrongPass1!",
	passwordConfirmation: "StrongPass1!"
};

describe("password-reset model reset", () => {
	beforeEach(() => {
		state.account = { id: "9b7a6a2e-5cf0-4c2b-a0b8-4b9f2f5c1d3a" };
		state.queries = [];
		secretMock.hash.mockClear();
	});

	it("updates the password and deletes sessions and reset tokens in one transaction", async () => {
		await expect(reset(attrs)).resolves.toBe(true);

		expect(secretMock.hash).toHaveBeenCalledWith(attrs.password);
		expect(state.queries).toHaveLength(3);
		expect(state.queries[0]?.sql).toContain(
			"email_verified_at IS NOT NULL"
		);
		expect(state.queries[0]?.sql).toContain("email_verified_at <= now()");
		expect(state.queries[1]?.sql).toContain("DELETE FROM sessions");
		expect(state.queries[1]?.values).toContain(state.account?.id);
		expect(state.queries[2]?.sql).toContain("DELETE FROM password_resets");
	});

	it("returns false without deleting sessions when the reset token is not valid", async () => {
		state.account = null;

		await expect(reset(attrs)).resolves.toBe(false);
		expect(state.queries).toHaveLength(1);
		expect(state.queries[0]?.sql).toContain("UPDATE accounts");
	});

	it("rejects mismatched password confirmation before writing", async () => {
		await expect(
			reset({
				...attrs,
				passwordConfirmation: "DifferentPass1!"
			})
		).rejects.toMatchObject({ code: "confirmation-mismatch" });
		expect(secretMock.hash).not.toHaveBeenCalled();
		expect(state.queries).toHaveLength(0);
	});
});
