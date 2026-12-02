import { describe, expect, test } from "vitest";

import type { EditionWrapped } from "@/domains/item-release/schema";

import {
	editionEntries,
	editionWrappedNodes,
	editionWrappedText
} from "./edition-wrapped";
import { Translate } from "./translate";

const t: Translate = ((key: string, options?: Record<string, unknown>) => {
	switch (key) {
		case "colors.value":
			return `color ${options?.color}`;
		case "colors.value_editioned":
			return `color ${options?.color} (${options?.edition})`;
		case "rarities.value":
			return `rarity ${options?.rarity}`;
		case "rarities.value_editioned":
			return `rarity ${options?.rarity} (${options?.edition})`;
		case "stack-sizes.value":
			return `stack ${options?.stackSize}`;
		case "stack-sizes.value_editioned":
			return `stack ${options?.stackSize} (${options?.edition})`;
		case "translation-keys.value":
			return `key ${options?.translationKey}`;
		case "translation-keys.value_editioned":
			return `key ${options?.translationKey} (${options?.edition})`;
		case "added-versions.value":
			return `${options?.version}`;
		case "added-versions.value_editioned":
			return `${options?.version} (${options?.edition})`;
		case "removed-versions.value":
			return `${options?.version}`;
		case "removed-versions.value_editioned":
			return `${options?.version} (${options?.edition})`;
		default:
			return key;
	}
}) as unknown as Translate;

describe(editionEntries.name, () => {
	test("returns empty array for null input", () => {
		expect(editionEntries(null)).toEqual([]);
	});

	test("returns empty array for undefined input", () => {
		expect(editionEntries(undefined)).toEqual([]);
	});

	test("returns single both entry", () => {
		expect(
			editionEntries({ both: "common" } as EditionWrapped<string>)
		).toEqual([{ edition: "both", value: "common" }]);
	});

	test("returns separate entries for java and bedrock", () => {
		expect(
			editionEntries({
				java: "blue",
				bedrock: "red"
			} as EditionWrapped<string>)
		).toEqual([
			{ edition: "bedrock", value: "red" },
			{ edition: "java", value: "blue" }
		]);
	});
});

describe(editionWrappedText.name, () => {
	test("returns empty array for null input", () => {
		expect(editionWrappedText(t, null, "colors", "color")).toEqual([]);
	});

	test("returns single value for both edition", () => {
		expect(
			editionWrappedText(
				t,
				{ both: "common" } as EditionWrapped<string>,
				"colors",
				"color"
			)
		).toBe("color common");
	});

	test("includes edition names for per-edition values", () => {
		expect(
			editionWrappedText(
				t,
				{ java: "blue", bedrock: "red" } as EditionWrapped<string>,
				"colors",
				"color"
			)
		).toEqual(["color red (bedrock)", "color blue (java)"]);
	});

	test("omits both when edition-specific values exist", () => {
		expect(
			editionWrappedText(
				t,
				{
					both: "common",
					java: "blue"
				} as unknown as EditionWrapped<string>,
				"colors",
				"color"
			)
		).toEqual(["color blue (java)"]);
	});
});

describe(editionWrappedNodes.name, () => {
	test("returns null for null input", () => {
		expect(editionWrappedNodes(t, null, "colors", "color")).toBeNull();
	});

	test("returns single text node for both edition", () => {
		expect(
			editionWrappedNodes(
				t,
				{ both: "common" } as EditionWrapped<string>,
				"colors",
				"color"
			)
		).toBe("color common");
	});

	test("includes edition names for per-edition values", () => {
		const result = editionWrappedNodes(
			t,
			{ java: "blue", bedrock: "red" } as EditionWrapped<string>,
			"colors",
			"color"
		);

		expect(result).not.toBeNull();
		if (result && typeof result !== "string") {
			const texts = result.props.children as Array<{
				props: { children: string };
			}>;
			expect(texts.map((li) => li.props.children)).toEqual([
				"color red (bedrock)",
				"color blue (java)"
			]);
		} else {
			throw new Error("expected React element");
		}
	});
});
