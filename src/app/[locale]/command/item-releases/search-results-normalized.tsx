import { parseISO } from "date-fns";
import { ComponentProps, ReactNode } from "react";

import Anchor, { AnchorHref } from "@/components/Anchor/Anchor";
import { Field } from "@/components/DataTable/DataTable";
import SearchResults from "@/components/SearchResults/SearchResults";
import StatsCard from "@/components/StatsCard/StatsCard";
import {
	EditionWrapped,
	NormalizedItemRelease
} from "@/domains/item-release/schema";
import { loadPageTranslations } from "@/i18n/server";
import { SupportedLocale } from "@/i18n/settings";
import { confirmAuthorization } from "@/library/authorization";

type Translate = (key: string, options?: Record<string, unknown>) => string;

const editionEntries = <T,>(
	value: EditionWrapped<T> | null | undefined
): Array<{ edition: "bedrock" | "java" | "both"; value: T }> => {
	if (!value) {
		return [];
	}

	const entries: Array<{ edition: "bedrock" | "java" | "both"; value: T }> =
		[];

	if (value.both !== undefined) {
		entries.push({ edition: "both", value: value.both });
	}

	if (value.bedrock !== undefined) {
		entries.push({ edition: "bedrock", value: value.bedrock });
	}

	if (value.java !== undefined) {
		entries.push({ edition: "java", value: value.java });
	}

	return entries;
};

const editionWrappedText = <T,>(
	t: Translate,
	value: EditionWrapped<T> | null | undefined,
	key: string,
	paramName: string
): string | Array<string> => {
	const entries = editionEntries(value);

	if (entries.length === 0) {
		return [];
	}

	if (entries.length === 1 && entries[0].edition === "both") {
		return t(`${key}.value`, { [paramName]: entries[0].value });
	}

	return entries
		.filter((entry) => entry.edition !== "both")
		.map((entry) =>
			t(`${key}.value`, {
				context: "editioned",
				edition: entry.edition,
				[paramName]: entry.value
			})
		);
};

const editionWrappedNodes = <T,>(
	t: Translate,
	value: EditionWrapped<T> | null | undefined,
	key: string,
	paramName: string
): ReactNode => {
	const entries = editionEntries(value);

	if (entries.length === 0) {
		return null;
	}

	if (entries.length === 1 && entries[0].edition === "both") {
		return t(`${key}.value`, { [paramName]: entries[0].value });
	}

	const parts = entries.filter((entry) => entry.edition !== "both");

	return (
		<ul>
			{parts.map((entry) => (
				<li key={entry.edition}>
					{t(`${key}.value`, {
						context: "editioned",
						edition: entry.edition,
						[paramName]: entry.value
					})}
				</li>
			))}
		</ul>
	);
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
								? (`${itemHrefPrefix}/${itemRelease.itemIdentityId}` as AnchorHref<unknown>)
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
							itemRelease.colors
								? {
										key: t("colors.label"),
										value: editionWrappedText(
											t,
											itemRelease.colors,
											"colors",
											"color"
										)
									}
								: undefined,
							{
								key: t("rarities.label"),
								value: editionWrappedText(
									t,
									itemRelease.rarities,
									"rarities",
									"rarity"
								)
							},
							{
								key: t("stack-sizes.label"),
								value: editionWrappedText(
									t,
									itemRelease.stackSizes,
									"stack-sizes",
									"stackSize"
								)
							},
							itemRelease.translationKeys
								? {
										key: t("translation-keys.label"),
										value: editionWrappedText(
											t,
											itemRelease.translationKeys,
											"translation-keys",
											"translationKey"
										),
										isLarge: true
									}
								: undefined,
							{
								id: "added-versions",
								key: t("added-versions.label"),
								value: editionWrappedText(
									t,
									itemRelease.addedVersions,
									"added-versions",
									"version"
								)
							},
							itemRelease.removedVersions
								? {
										id: "removed-versions",
										key: t("removed-versions.label"),
										value: editionWrappedText(
											t,
											itemRelease.removedVersions,
											"removed-versions",
											"version"
										)
									}
								: undefined,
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
					{({ identifier, itemIdentityId }: NormalizedItemRelease) =>
						itemHrefPrefix ? (
							<Anchor
								href={
									`${itemHrefPrefix}/${itemIdentityId}` as AnchorHref<unknown>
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

				<Field fieldPath="colors" label={t("colors.label")}>
					{({ colors }: NormalizedItemRelease) =>
						editionWrappedNodes(t, colors, "colors", "color")
					}
				</Field>

				<Field fieldPath="rarities" label={t("rarities.label")}>
					{({ rarities }: NormalizedItemRelease) =>
						editionWrappedNodes(t, rarities, "rarities", "rarity")
					}
				</Field>

				<Field fieldPath="stackSizes" label={t("stack-sizes.label")}>
					{({ stackSizes }: NormalizedItemRelease) =>
						editionWrappedNodes(
							t,
							stackSizes,
							"stack-sizes",
							"stackSize"
						)
					}
				</Field>

				<Field
					fieldPath="translationKeys"
					label={t("translation-keys.label")}
				>
					{({ translationKeys }: NormalizedItemRelease) =>
						editionWrappedNodes(
							t,
							translationKeys,
							"translation-keys",
							"translationKey"
						)
					}
				</Field>

				<Field
					fieldPath="addedVersions"
					label={t("added-versions.label")}
				>
					{({ addedVersions }: NormalizedItemRelease) =>
						editionWrappedNodes(
							t,
							addedVersions,
							"added-versions",
							"version"
						)
					}
				</Field>

				<Field
					fieldPath="removedVersions"
					label={t("removed-versions.label")}
				>
					{({ removedVersions }: NormalizedItemRelease) =>
						editionWrappedNodes(
							t,
							removedVersions,
							"removed-versions",
							"version"
						)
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
