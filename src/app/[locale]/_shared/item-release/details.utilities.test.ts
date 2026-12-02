import { describe, expect, test } from "vitest";

import {
	EditionWrapped,
	NormalizedItemRelease
} from "@/domains/item-release/schema";

import { buildItemDetailPairs, ItemDetailPair } from "./details.utilities";
import { Translate } from "./translate";

const item = (overrides: Partial<NormalizedItemRelease> = {}) =>
	({
		id: "00000000-0000-0000-0000-000000000000",
		itemIdentityId: "00000000-0000-0000-0000-000000000000",
		identifier: "minecraft:stone",
		variant: "",
		isVariant: false,
		colors: null,
		rarities: { both: "common" },
		stackSizes: { both: 64 },
		translationKeys: null,
		addedVersions: { both: "1.16" },
		removedVersions: null,
		editions: ["java"],
		cyclesCount: 1,
		cycleNames: ["test"],
		releasesCount: 1,
		versions: ["1.16"],
		firstProductionReleasedOn: null,
		isAvailableForTools: true,
		...overrides
	}) satisfies NormalizedItemRelease as NormalizedItemRelease;

const t = ((key: string, options?: Record<string, unknown>) => {
	switch (key) {
		case "identifier.label":
			return "Identifier";
		case "variant.label":
			return "Variant";
		case "colors.label":
			return "Colors";
		case "rarities.label":
			return "Rarities";
		case "stack-sizes.label":
			return "Stack sizes";
		case "translation-keys.label":
			return "Translation keys";
		case "added-versions.label":
			return "Added versions";
		case "removed-versions.label":
			return "Removed versions";
		case "editions.label":
			return "Editions";
		case "cycles-count.label":
			return "Cycles";
		case "releases-count.label":
			return "Releases";
		case "first-production-released-on.label":
			return "First production release";
		case "is-available-for-tools.label":
			return "Available for tools";
		default: {
			const value =
				options?.color ??
				options?.rarity ??
				options?.stackSize ??
				options?.translationKey ??
				options?.version ??
				options?.edition ??
				options?.count ??
				options?.identifier ??
				options?.variant;

			return `${key}:${String(value)}`;
		}
	}
}) as unknown as Translate;

const labels = (pairs: Array<ItemDetailPair | undefined>) =>
	pairs
		.filter((pair): pair is ItemDetailPair => Boolean(pair))
		.map((pair) => pair.key);

const pair = (pairs: Array<ItemDetailPair | undefined>, key: string) => {
	const found = pairs.find((candidate) => candidate?.key === key);

	if (!found) {
		throw new Error(`Missing pair: ${key}`);
	}

	return found;
};

describe(buildItemDetailPairs.name, () => {
	test("builds the full detail set with presentation flags", () => {
		const pairs = buildItemDetailPairs(
			item({
				colors: { java: "blue" },
				removedVersions: { both: "1.20" },
				translationKeys: { both: "item.stone" }
			}),
			t
		);

		expect(labels(pairs)).toEqual([
			"Identifier",
			"Colors",
			"Rarities",
			"Stack sizes",
			"Translation keys",
			"Added versions",
			"Removed versions",
			"Editions",
			"Cycles",
			"Releases",
			"First production release"
		]);
		expect(pair(pairs, "Identifier")).toMatchObject({
			isHighlighted: true,
			isLarge: true
		});
		expect(pair(pairs, "Translation keys")).toMatchObject({
			isLarge: true
		});
	});

	test("omits optional values that are not present", () => {
		const pairs = buildItemDetailPairs(item(), t);

		expect(labels(pairs)).not.toContain("Variant");
		expect(labels(pairs)).not.toContain("Colors");
		expect(labels(pairs)).not.toContain("Translation keys");
		expect(labels(pairs)).not.toContain("Removed versions");
	});

	test("adds availability only when requested", () => {
		expect(labels(buildItemDetailPairs(item(), t))).not.toContain(
			"Available for tools"
		);

		expect(
			labels(
				buildItemDetailPairs(item(), t, { includeAvailability: true })
			)
		).toContain("Available for tools");
	});

	test("omits rarities when value is null", () => {
		const pairs = buildItemDetailPairs(
			item({ rarities: null as unknown as EditionWrapped<string> }),
			t
		);

		expect(labels(pairs)).not.toContain("Rarities");
	});

	test("omits stack sizes when value is null", () => {
		const pairs = buildItemDetailPairs(
			item({ stackSizes: null as unknown as EditionWrapped<number> }),
			t
		);

		expect(labels(pairs)).not.toContain("Stack sizes");
	});

	test("omits added versions when value is null", () => {
		const pairs = buildItemDetailPairs(
			item({ addedVersions: null as unknown as EditionWrapped<string> }),
			t
		);

		expect(labels(pairs)).not.toContain("Added versions");
	});

	test("does not throw on malformed firstProductionReleasedOn", () => {
		expect(() =>
			buildItemDetailPairs(
				item({ firstProductionReleasedOn: "not-a-date" }),
				t
			)
		).not.toThrow();
	});
});
