import { parseISO } from "date-fns";

import { NormalizedItemRelease } from "@/domains/item-release/schema";

import { editionWrappedText } from "./edition-wrapped";
import { Translate } from "./translate";

export type ItemDetailPair = {
	id?: string;
	key: string;
	value: string | Array<string>;
	isHighlighted?: boolean;
	isLarge?: boolean;
};

export type ItemDetailOptions = {
	includeAvailability?: boolean;
};

export const buildItemDetailPairs = (
	item: NormalizedItemRelease,
	t: Translate,
	options: ItemDetailOptions = {}
) => {
	const { includeAvailability = false } = options;

	const parseFirstProductionReleasedOn = (
		value: string | null | undefined
	): Date | undefined => {
		if (!value) {
			return undefined;
		}
		try {
			return parseISO(value);
		} catch {
			return undefined;
		}
	};

	const pairs: Array<ItemDetailPair | undefined> = [
		{
			key: t("identifier.label"),
			value: t("identifier.value", { identifier: item.identifier }),
			isHighlighted: true,
			isLarge: true
		},
		item.isVariant
			? {
					key: t("variant.label"),
					value: t("variant.value", { variant: item.variant })
				}
			: undefined,
		item.colors
			? {
					key: t("colors.label"),
					value: editionWrappedText(t, item.colors, "colors", "color")
				}
			: undefined,
		item.rarities
			? {
					key: t("rarities.label"),
					value: editionWrappedText(
						t,
						item.rarities,
						"rarities",
						"rarity"
					)
				}
			: undefined,
		item.stackSizes
			? {
					key: t("stack-sizes.label"),
					value: editionWrappedText(
						t,
						item.stackSizes,
						"stack-sizes",
						"stackSize"
					)
				}
			: undefined,
		item.translationKeys
			? {
					key: t("translation-keys.label"),
					value: editionWrappedText(
						t,
						item.translationKeys,
						"translation-keys",
						"translationKey"
					),
					isLarge: true
				}
			: undefined,
		item.addedVersions
			? {
					id: "added-versions",
					key: t("added-versions.label"),
					value: editionWrappedText(
						t,
						item.addedVersions,
						"added-versions",
						"version"
					)
				}
			: undefined,
		item.removedVersions
			? {
					id: "removed-versions",
					key: t("removed-versions.label"),
					value: editionWrappedText(
						t,
						item.removedVersions,
						"removed-versions",
						"version"
					)
				}
			: undefined,
		{
			key: t("editions.label"),
			value: item.editions.map((edition) =>
				t("editions.value", { edition })
			)
		},
		{
			id: "cycles-count",
			key: t("cycles-count.label"),
			value: t("cycles-count.value", { count: item.cyclesCount })
		},
		{
			key: t("releases-count.label"),
			value: t("releases-count.value", {
				count: item.releasesCount
			})
		},
		{
			key: t("first-production-released-on.label"),
			value: t("first-production-released-on.value", {
				context: item.firstProductionReleasedOn
					? undefined
					: "upcoming",
				firstProductionReleasedOn: parseFirstProductionReleasedOn(
					item.firstProductionReleasedOn
				)
			})
		}
	];

	if (includeAvailability) {
		pairs.push({
			key: t("is-available-for-tools.label"),
			value: t("is-available-for-tools.value", {
				context: item.isAvailableForTools ? "yes" : "no"
			})
		});
	}

	return pairs;
};
