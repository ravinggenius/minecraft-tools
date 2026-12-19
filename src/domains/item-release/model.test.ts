import { beforeEach, describe, expect, it, vi } from "vitest";

import { ImportItemRelease } from "./schema";

const state = vi.hoisted(() => ({
	identityId: "00000000-0000-4000-8000-000000000001",
	linkResults: [] as Array<Array<{ itemId: string; releaseId: string }>>,
	anyCalls: 0,
	queries: [] as Array<{
		sql: string;
		values?: ReadonlyArray<unknown>;
	}>,
	transactionCalls: 0
}));

const poolMock = vi.hoisted(() => ({
	transaction: vi.fn()
}));

vi.mock("@/library/authorization", () => ({
	confirmAuthorization: vi.fn(),
	enforceAuthorization: vi.fn()
}));

vi.mock("@/services/datastore-service/service", async () => {
	const { sql } = await import("slonik");

	return { pool: Promise.resolve(poolMock), sql };
});

const { doImport } = await import("./model");

const makeItemRelease = (
	overrides: Partial<ImportItemRelease> = {}
): ImportItemRelease => ({
	identifier: "minecraft:apple",
	rarity: "common",
	stackSize: 64,
	releases: [
		{
			edition: "java",
			version: "1.0"
		}
	],
	...overrides
});

describe("item-release model doImport", () => {
	beforeEach(() => {
		state.identityId = "00000000-0000-4000-8000-000000000001";
		state.linkResults = [];
		state.anyCalls = 0;
		state.queries = [];
		state.transactionCalls = 0;

		poolMock.transaction.mockReset();
		poolMock.transaction.mockImplementation(
			async (
				fn: (tx: {
					any: () => Promise<
						Array<{ itemId: string; releaseId: string }>
					>;
					oneFirst: () => Promise<string>;
					query: (query: {
						sql: string;
						values?: ReadonlyArray<unknown>;
					}) => Promise<void>;
				}) => Promise<unknown>
			) => {
				state.transactionCalls += 1;

				return fn({
					any: async () => {
						const result = state.linkResults[state.anyCalls] ?? [];
						state.anyCalls += 1;

						return result;
					},
					oneFirst: async () => state.identityId,
					query: async (query) => {
						state.queries.push(query);
					}
				});
			}
		);
	});

	it("does nothing for an empty batch", async () => {
		await doImport([]);

		expect(state.transactionCalls).toBe(0);
	});

	it("rejects a batch with mixed identities before writing", async () => {
		await expect(
			doImport([
				makeItemRelease(),
				makeItemRelease({ identifier: "minecraft:golden_apple" })
			])
		).rejects.toThrow(
			"All item releases in an import batch must share an identifier and variant."
		);

		expect(state.transactionCalls).toBe(0);
	});

	it("rejects a batch with mixed variants before writing", async () => {
		await expect(
			doImport([
				makeItemRelease(),
				makeItemRelease({ variant: "enchanted" })
			])
		).rejects.toThrow(
			"All item releases in an import batch must share an identifier and variant."
		);

		expect(state.transactionCalls).toBe(0);
	});

	it("skips reconciliation when no target links were imported", async () => {
		state.linkResults = [[]];

		await doImport([makeItemRelease()]);

		expect(state.transactionCalls).toBe(1);
		expect(state.queries).toHaveLength(0);
	});

	it("reconciles stale links and orphan items across the whole identity", async () => {
		state.linkResults = [
			[
				{
					releaseId: "00000000-0000-4000-8000-000000000010",
					itemId: "00000000-0000-4000-8000-000000000020"
				}
			]
		];

		await doImport([makeItemRelease()]);

		expect(state.queries).toHaveLength(2);

		const [linkDelete, itemDelete] = state.queries;
		expect(linkDelete?.sql).toContain("DELETE FROM item_releases");
		expect(linkDelete?.sql).toContain("i.item_identity_id");
		expect(linkDelete?.sql).not.toContain("r.edition");
		expect(linkDelete?.sql).not.toContain("ANY");
		expect(itemDelete?.sql).toContain("DELETE FROM items");
		expect(itemDelete?.sql).toContain("i.item_identity_id");
	});

	it("collects target links from every segment in the batch", async () => {
		const firstReleaseId = "00000000-0000-4000-8000-000000000010";
		const firstItemId = "00000000-0000-4000-8000-000000000020";
		const secondReleaseId = "00000000-0000-4000-8000-000000000011";
		const secondItemId = "00000000-0000-4000-8000-000000000021";

		state.linkResults = [
			[{ releaseId: firstReleaseId, itemId: firstItemId }],
			[{ releaseId: secondReleaseId, itemId: secondItemId }]
		];

		await doImport([
			makeItemRelease(),
			makeItemRelease({
				releases: [
					{
						edition: "bedrock",
						version: "1.0"
					}
				]
			})
		]);

		expect(state.anyCalls).toBe(2);
		expect(state.queries).toHaveLength(2);

		const linkDeleteValues = JSON.stringify(state.queries[0]?.values ?? []);
		expect(linkDeleteValues).toContain(firstReleaseId);
		expect(linkDeleteValues).toContain(firstItemId);
		expect(linkDeleteValues).toContain(secondReleaseId);
		expect(linkDeleteValues).toContain(secondItemId);
	});
});
