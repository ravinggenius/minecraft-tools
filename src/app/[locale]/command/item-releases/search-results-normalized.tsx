import { parseISO } from "date-fns";
import { ComponentProps } from "react";

import { buildItemDetailPairs } from "@/app/[locale]/_shared/item-release/details.utilities";
import { editionWrappedNodes } from "@/app/[locale]/_shared/item-release/edition-wrapped";
import Anchor, { AnchorHref } from "@/components/Anchor/Anchor";
import { Field } from "@/components/DataTable/DataTable";
import SearchResults from "@/components/SearchResults/SearchResults";
import StatsCard from "@/components/StatsCard/StatsCard";
import { NormalizedItemRelease } from "@/domains/item-release/schema";
import { loadPageTranslations } from "@/i18n/server";
import { SupportedLocale } from "@/i18n/settings";
import { confirmAuthorization } from "@/library/authorization";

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
						pairs={buildItemDetailPairs(itemRelease, t, {
							includeAvailability: mayEditItemReleases
						})}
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
