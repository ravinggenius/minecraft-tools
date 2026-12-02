import { describe, expect, test } from "vitest";

import { FlattenedItemRelease } from "@/domains/item-release/schema";

import {
	buildDetailChangelog,
	buildDetailChangesText,
	buildEditionChangelog,
	DetailChangeField,
	DetailChangelogEntry,
	detailChangeValue,
	groupDetailRanges,
	sameDetails
} from "./changelog.utilities";
import { Translate } from "./translate";

const release = (
	overrides: Partial<FlattenedItemRelease> &
		Pick<FlattenedItemRelease, "version" | "rarity" | "stackSize">
) =>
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
	}) satisfies FlattenedItemRelease as FlattenedItemRelease;

const changelogEntry = (overrides: Partial<DetailChangelogEntry> = {}) =>
	({
		fromVersion: "1.18",
		toVersion: "1.18",
		color: "blue",
		rarity: "uncommon",
		stackSize: 64,
		translationKey: "item.stone",
		isInitial: false,
		changes: ["color", "rarity"],
		...overrides
	}) satisfies DetailChangelogEntry as DetailChangelogEntry;

const t = ((key: string, options?: Record<string, unknown>) => {
	switch (key) {
		case "changelog.change-added":
			return "Added";
		case "changelog.change-color":
			return `Color: ${options?.value}`;
		case "changelog.change-rarity":
			return `Rarity: ${options?.value}`;
		case "changelog.change-stackSize":
			return `Stack size: ${options?.value}`;
		case "changelog.change-translationKey":
			return `Translation key: ${options?.value}`;
		default:
			return key;
	}
}) as unknown as Translate;

const tResults = ((key: string, options?: Record<string, unknown>) => {
	switch (key) {
		case "colors.value":
			return `color ${options?.color}`;
		case "rarities.value":
			return `rarity ${options?.rarity}`;
		case "stack-sizes.value":
			return `stack ${options?.stackSize}`;
		case "translation-keys.value":
			return `key ${options?.translationKey}`;
		default:
			return key;
	}
}) as unknown as Translate;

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

describe(buildEditionChangelog.name, () => {
	test("groups releases by edition and sorts editions", () => {
		const sections = buildEditionChangelog([
			release({
				edition: "java",
				version: "1.16",
				rarity: "common",
				stackSize: 64
			}),
			release({
				edition: "bedrock",
				version: "1.16",
				rarity: "common",
				stackSize: 64
			}),
			release({
				edition: "java",
				version: "1.17",
				rarity: "uncommon",
				stackSize: 64
			})
		]);

		expect(sections.map((section) => section.edition)).toEqual([
			"bedrock",
			"java"
		]);

		const java = sections.find((section) => section.edition === "java");

		expect(java?.changelog.map((entry) => entry.fromVersion)).toEqual([
			"1.17",
			"1.16"
		]);
		expect(java?.changelog[1].isInitial).toBe(true);
	});

	test("returns an empty list when there are no releases", () => {
		expect(buildEditionChangelog([])).toEqual([]);
	});
});

describe(buildDetailChangesText.name, () => {
	test("joins the translated changes for a non-initial entry", () => {
		expect(buildDetailChangesText(changelogEntry(), t, tResults)).toBe(
			"Color: color blue, Rarity: rarity uncommon"
		);
	});

	test("prefixes initial entries and skips empty values", () => {
		expect(
			buildDetailChangesText(
				changelogEntry({
					color: null,
					isInitial: true,
					translationKey: null,
					changes: ["color", "rarity", "stackSize", "translationKey"]
				}),
				t,
				tResults
			)
		).toBe("Added: Rarity: rarity uncommon, Stack size: stack 64");
	});

	test("returns only the prefix for an initial entry without values", () => {
		expect(
			buildDetailChangesText(
				changelogEntry({
					color: null,
					isInitial: true,
					translationKey: null,
					changes: ["color", "translationKey"]
				}),
				t,
				tResults
			)
		).toBe("Added");
	});

	test("throws for an unknown detail change field instead of dropping it", () => {
		const entry = changelogEntry({ changes: ["color"] });

		expect(() =>
			detailChangeValue(entry, "weight" as DetailChangeField, tResults)
		).toThrow();
	});
});
