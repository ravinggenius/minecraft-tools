import { parseISO } from "date-fns";
import { ComponentProps, ReactNode } from "react";

import Anchor, { AnchorHref } from "@/components/Anchor/Anchor";
import { Field } from "@/components/DataTable/DataTable";
import SearchResults from "@/components/SearchResults/SearchResults";
import StatsCard from "@/components/StatsCard/StatsCard";
import {
	EditionWrapped,
	NormalizedItemRelease,
	ReleaseRange
} from "@/domains/item-release/schema";
import { loadPageTranslations } from "@/i18n/server";
import { SupportedLocale } from "@/i18n/settings";
import { confirmAuthorization } from "@/library/authorization";

type Translate = (key: string, options?: Record<string, unknown>) => string;

const formatRange = (range: ReleaseRange): string =>
	range.from === range.to ? range.from : `${range.from} – ${range.to}`;

const editionWrappedRangeText = (
	t: Translate,
	value: EditionWrapped<ReleaseRange> | null | undefined,
	key: string
): string | Array<string> => {
	if (!value) {
		return [];
	}

	const { bedrock, java, both } = value;

	if (bedrock ?? java) {
		return [
			bedrock
				? t(`${key}.value`, {
						context: "editioned",
						edition: "bedrock",
						range: formatRange(bedrock)
					})
				: null,
			java
				? t(`${key}.value`, {
						context: "editioned",
						edition: "java",
						range: formatRange(java)
					})
				: null
		].filter((entry): entry is string => Boolean(entry));
	}

	return both ? t(`${key}.value`, { range: formatRange(both) }) : [];
};

const editionWrappedRangeNodes = (
	t: Translate,
	value: EditionWrapped<ReleaseRange> | null | undefined,
	key: string
): ReactNode => {
	if (!value) {
		return null;
	}

	const { bedrock, java, both } = value;

	if (bedrock ?? java) {
		return (
			<ul>
				{bedrock ? (
					<li>
						{t(`${key}.value`, {
							context: "editioned",
							edition: "bedrock",
							range: formatRange(bedrock)
						})}
					</li>
				) : null}
				{java ? (
					<li>
						{t(`${key}.value`, {
							context: "editioned",
							edition: "java",
							range: formatRange(java)
						})}
					</li>
				) : null}
			</ul>
		);
	}

	return both ? t(`${key}.value`, { range: formatRange(both) }) : null;
};

export default async function PageSearchResultsNormalized({
	className,
	itemHrefPrefix,
	itemReleases,
	locale,
	view
}: {
	className?: string;
	itemHrefPrefix?: string;
	itemReleases: Readonly<Array<NormalizedItemRelease>>;
	locale: SupportedLocale;
	view: ComponentProps<typeof SearchResults>["view"];
}) {
	const { t } = await loadPageTranslations(
		locale,
		"page-component-compendium-items-results"
	);

	const mayEditItemReleases = await confirmAuthorization([
		"update",
		"any",
		"item-release"
	]);

	return (
		<SearchResults {...{ className, locale, view }} records={itemReleases}>
			<SearchResults.List>
				{(itemRelease: NormalizedItemRelease) => (
					<StatsCard
						{...{ locale }}
						href={
							itemHrefPrefix
								? (`${itemHrefPrefix}/${itemRelease.itemId}` as AnchorHref<unknown>)
								: undefined
						}
						pairs={[
							{
								key: t("identifier.label"),
								value: t("identifier.value", {
									identifier: itemRelease.identifier
								}),
								isHighlighted: true,
								isLarge: true
							},
							itemRelease.isVariant
								? {
										key: t("variant.label"),
										value: t("variant.value", {
											variant: itemRelease.variant
										})
									}
								: undefined,
							itemRelease.color
								? {
										key: t("color.label"),
										value: t("color.value", {
											color: itemRelease.color
										})
									}
								: undefined,
							{
								key: t("rarity.label"),
								value: t("rarity.value", {
									rarity: itemRelease.rarity
								})
							},
							{
								key: t("stack-size.label"),
								value: t("stack-size.value", {
									count: itemRelease.stackSize
								})
							},
							itemRelease.translationKey
								? {
										key: t("translation-key.label"),
										value: t("translation-key.value", {
											translationKey:
												itemRelease.translationKey
										}),
										isLarge: true
									}
								: undefined,
							{
								id: "version-ranges",
								key: t("version-ranges.label"),
								value: editionWrappedRangeText(
									t,
									itemRelease.versionRanges,
									"version-ranges"
								)
							},
							{
								id: "cycle-ranges",
								key: t("cycle-ranges.label"),
								value: editionWrappedRangeText(
									t,
									itemRelease.cycleRanges,
									"cycle-ranges"
								)
							},
							{
								key: t("editions.label"),
								value: itemRelease.editions.map((edition) =>
									t("editions.value", { edition })
								)
							},
							{
								id: "cycles-count",
								key: t("cycles-count.label"),
								value: t("cycles-count.value", {
									count: itemRelease.cyclesCount
								})
							},
							{
								key: t("releases-count.label"),
								value: t("releases-count.value", {
									count: itemRelease.releasesCount
								})
							},
							{
								key: t("first-production-released-on.label"),
								value: t("first-production-released-on.value", {
									context:
										itemRelease.firstProductionReleasedOn
											? undefined
											: "upcoming",
									firstProductionReleasedOn:
										itemRelease.firstProductionReleasedOn
											? parseISO(
													itemRelease.firstProductionReleasedOn
												)
											: undefined
								})
							},
							mayEditItemReleases
								? {
										key: t("is-available-for-tools.label"),
										value: t(
											"is-available-for-tools.value",
											{
												context:
													itemRelease.isAvailableForTools
														? "yes"
														: "no"
											}
										)
									}
								: undefined
						]}
						title={t("list.card.title", {
							context: itemRelease.isVariant
								? "is-variant"
								: undefined,
							identifier: itemRelease.identifier,
							variant: itemRelease.variant
						})}
						variant="flat"
					/>
				)}
			</SearchResults.List>

			<SearchResults.Table
				caption={t("table.caption", { count: itemReleases.length })}
			>
				<Field fieldPath="identifier" label={t("identifier.label")}>
					{({ identifier, itemId }: NormalizedItemRelease) =>
						itemHrefPrefix ? (
							<Anchor
								href={
									`${itemHrefPrefix}/${itemId}` as AnchorHref<unknown>
								}
								variant="inline"
							>
								{t("identifier.value", { identifier })}
							</Anchor>
						) : (
							t("identifier.value", { identifier })
						)
					}
				</Field>

				<Field fieldPath="variant" label={t("variant.label")}>
					{({ variant }: NormalizedItemRelease) =>
						t("variant.value", { variant })
					}
				</Field>

				<Field fieldPath="color" label={t("color.label")}>
					{({ color }: NormalizedItemRelease) =>
						color ? t("color.value", { color }) : null
					}
				</Field>

				<Field fieldPath="rarity" label={t("rarity.label")}>
					{({ rarity }: NormalizedItemRelease) =>
						t("rarity.value", { rarity })
					}
				</Field>

				<Field fieldPath="stackSize" label={t("stack-size.label")}>
					{({ stackSize }: NormalizedItemRelease) =>
						t("stack-size.value", { count: stackSize })
					}
				</Field>

				<Field
					fieldPath="translationKey"
					label={t("translation-key.label")}
				>
					{({ translationKey }: NormalizedItemRelease) =>
						translationKey
							? t("translation-key.value", { translationKey })
							: null
					}
				</Field>

				<Field
					fieldPath="versionRanges"
					label={t("version-ranges.label")}
				>
					{({ versionRanges }: NormalizedItemRelease) =>
						editionWrappedRangeNodes(
							t,
							versionRanges,
							"version-ranges"
						)
					}
				</Field>

				<Field fieldPath="cycleRanges" label={t("cycle-ranges.label")}>
					{({ cycleRanges }: NormalizedItemRelease) =>
						editionWrappedRangeNodes(t, cycleRanges, "cycle-ranges")
					}
				</Field>

				<Field fieldPath="editions" label={t("editions.label")}>
					{({ editions }: NormalizedItemRelease) => (
						<ul>
							{editions.map((edition) => (
								<li key={edition}>
									{t("editions.value", { edition })}
								</li>
							))}
						</ul>
					)}
				</Field>

				<Field fieldPath="cyclesCount" label={t("cycles-count.label")}>
					{({ cyclesCount }: NormalizedItemRelease) =>
						t("cycles-count.value", { count: cyclesCount })
					}
				</Field>

				<Field
					fieldPath="releasesCount"
					label={t("releases-count.label")}
				>
					{({ releasesCount }: NormalizedItemRelease) =>
						t("releases-count.value", { count: releasesCount })
					}
				</Field>

				<Field
					fieldPath="firstProductionReleasedOn"
					label={t("first-production-released-on.label")}
				>
					{({ firstProductionReleasedOn }: NormalizedItemRelease) =>
						t("first-production-released-on.value", {
							context: firstProductionReleasedOn
								? undefined
								: "upcoming",
							firstProductionReleasedOn: firstProductionReleasedOn
								? parseISO(firstProductionReleasedOn)
								: undefined
						})
					}
				</Field>

				{mayEditItemReleases ? (
					<Field
						fieldPath="isAvailableForTools"
						label={t("is-available-for-tools.label")}
					>
						{({ isAvailableForTools }: NormalizedItemRelease) =>
							t("is-available-for-tools.value", {
								context: isAvailableForTools ? "yes" : "no"
							})
						}
					</Field>
				) : null}
			</SearchResults.Table>
		</SearchResults>
	);
}
