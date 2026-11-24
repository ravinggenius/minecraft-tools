import { describe, expect, test } from "vitest";

import { FlattenedItemRelease } from "@/domains/item-release/schema";

import {
	buildDetailChangelog,
	groupDetailRanges,
	sameDetails
} from "./page.utilities";

const release = (
	overrides: Partial<FlattenedItemRelease> &
		Pick<FlattenedItemRelease, "version" | "rarity" | "stackSize">
): FlattenedItemRelease =>
	({
		id: "00000000-0000-0000-0000-000000000000",
		releaseId: "00000000-0000-0000-0000-000000000001",
		itemId: "00000000-0000-0000-0000-000000000002",
		itemIdentityId: "00000000-0000-0000-0000-000000000003",
		identifier: "minecraft:stone",
		variant: "",
		isVariant: false,
		color: null,
		translationKey: null,
		edition: "java",
		cycleName: "test",
		firstProductionReleasedOn: null,
		isAvailableForTools: true,
		...overrides
	}) as FlattenedItemRelease;

describe(sameDetails.name, () => {
	test("treats null and undefined as equal", () => {
		expect(
			sameDetails(
				{
					color: null,
					rarity: "common",
					stackSize: 64,
					translationKey: null
				},
				{
					color: undefined,
					rarity: "common",
					stackSize: 64,
					translationKey: undefined
				}
			)
		).toBe(true);
	});

	test("detects a changed field", () => {
		expect(
			sameDetails(
				{
					color: null,
					rarity: "common",
					stackSize: 64,
					translationKey: null
				},
				{
					color: null,
					rarity: "uncommon",
					stackSize: 64,
					translationKey: null
				}
			)
		).toBe(false);
	});
});

describe(groupDetailRanges.name, () => {
	test("groups consecutive releases with identical details", () => {
		const ranges = groupDetailRanges([
			release({ version: "1.16", rarity: "common", stackSize: 64 }),
			release({ version: "1.17", rarity: "common", stackSize: 64 }),
			release({ version: "1.18", rarity: "uncommon", stackSize: 64 })
		]);

		expect(ranges).toEqual([
			{
				fromVersion: "1.16",
				toVersion: "1.17",
				color: null,
				rarity: "common",
				stackSize: 64,
				translationKey: null
			},
			{
				fromVersion: "1.18",
				toVersion: "1.18",
				color: null,
				rarity: "uncommon",
				stackSize: 64,
				translationKey: null
			}
		]);
	});
});

describe(buildDetailChangelog.name, () => {
	test("returns newest changes first and marks changed fields", () => {
		const changelog = buildDetailChangelog([
			release({ version: "1.16", rarity: "common", stackSize: 64 }),
			release({ version: "1.17", rarity: "common", stackSize: 64 }),
			release({
				version: "1.18",
				rarity: "uncommon",
				stackSize: 64,
				color: "blue"
			})
		]);

		expect(changelog).toEqual([
			{
				fromVersion: "1.18",
				toVersion: "1.18",
				color: "blue",
				rarity: "uncommon",
				stackSize: 64,
				translationKey: null,
				isInitial: false,
				changes: ["color", "rarity"]
			},
			{
				fromVersion: "1.16",
				toVersion: "1.17",
				color: null,
				rarity: "common",
				stackSize: 64,
				translationKey: null,
				isInitial: true,
				changes: ["color", "rarity", "stackSize", "translationKey"]
			}
		]);
	});
});
