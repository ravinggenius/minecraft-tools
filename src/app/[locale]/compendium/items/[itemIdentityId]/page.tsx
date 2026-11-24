import { parseISO } from "date-fns";
import { Metadata } from "next";
import { notFound } from "next/navigation";

import { editionWrappedText } from "@/app/[locale]/command/item-releases/edition-wrapped";
import BreadcrumbTrailPortal from "@/components/BreadcrumbTrail/BreadcrumbTrailPortal";
import StatsCard from "@/components/StatsCard/StatsCard";
import { ITEM_IDENTITY } from "@/domains/item-identity/schema";
import * as itemReleaseModel from "@/domains/item-release/model";
import {
	FlattenedItemRelease,
	NormalizedItemRelease
} from "@/domains/item-release/schema";
import { loadPageTranslations } from "@/i18n/server";
import { buildBreadcrumbsWithPrefix } from "@/library/breadcrumbs";
import { ensureParams, LOCALE_PARAMS as PARAMS } from "@/library/route-meta";

import styles from "./page.module.scss";
import {
	buildDetailChangelog,
	DetailChangeField,
	DetailChangelogEntry
} from "./page.utilities";

export const generateMetadata = async ({
	params
}: PageProps<"/[locale]/compendium/items/[itemIdentityId]">) => {
	const { locale } = await ensureParams(PARAMS, params);

	const { t } = await loadPageTranslations(
		locale,
		"page-compendium-items-show",
		{
			keyPrefix: "metadata"
		}
	);

	return {
		title: t("title")
	} satisfies Metadata as Metadata;
};

export default async function Page({
	params
}: PageProps<"/[locale]/compendium/items/[itemIdentityId]">) {
	const { locale, itemIdentityId } = await ensureParams(
		PARAMS.extend({
			itemIdentityId: ITEM_IDENTITY.shape.id
		}),
		params
	);

	const item = await itemReleaseModel.getNormalized(itemIdentityId);

	if (!item) {
		notFound();
	}

	const releases =
		await itemReleaseModel.listFlattenedByItemIdentityId(itemIdentityId);

	const { t } = await loadPageTranslations(
		locale,
		"page-compendium-items-show",
		{
			keyPrefix: "content"
		}
	);

	const { t: tResults } = await loadPageTranslations(
		locale,
		"page-component-compendium-items-results"
	);

	const crumbs = await buildBreadcrumbsWithPrefix(locale, [
		{ name: "compendium" },
		{ name: "items" },
		{
			label: t("breadcrumb.short-name", {
				...item,
				context: item.isVariant ? "is-variant" : undefined
			}),
			name: "itemIdentityId",
			value: itemIdentityId
		}
	]);

	const releasesByEdition = new Map<
		NormalizedItemRelease["editions"][number],
		Array<FlattenedItemRelease>
	>();

	for (const release of releases) {
		const existing = releasesByEdition.get(release.edition);

		if (existing) {
			existing.push(release);
		} else {
			releasesByEdition.set(release.edition, [release]);
		}
	}

	const editionSections = Array.from(releasesByEdition.entries())
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([edition, editionReleases]) => ({
			edition,
			changelog: buildDetailChangelog(editionReleases)
		}));

	const versionText = (entry: DetailChangelogEntry) =>
		entry.fromVersion === entry.toVersion
			? entry.fromVersion
			: t("changelog.version-range", {
					from: entry.fromVersion,
					to: entry.toVersion
				});

	const changeLabel = (field: DetailChangeField) =>
		t(`changelog.change-${field}` as never);

	const changesText = (entry: DetailChangelogEntry) =>
		entry.isInitial
			? t("changelog.change-added")
			: entry.changes.map(changeLabel).join(", ");

	return (
		<>
			<BreadcrumbTrailPortal {...{ crumbs }} />

			<article className={styles.root}>
				<section className={styles.details}>
					<h2>{t("details-heading")}</h2>

					<StatsCard
						{...{ locale }}
						pairs={[
							{
								key: tResults("identifier.label"),
								value: tResults("identifier.value", {
									identifier: item.identifier
								}),
								isHighlighted: true,
								isLarge: true
							},
							item.isVariant
								? {
										key: tResults("variant.label"),
										value: tResults("variant.value", {
											variant: item.variant
										})
									}
								: undefined,
							item.colors
								? {
										key: tResults("colors.label"),
										value: editionWrappedText(
											tResults,
											item.colors,
											"colors",
											"color"
										)
									}
								: undefined,
							{
								key: tResults("rarities.label"),
								value: editionWrappedText(
									tResults,
									item.rarities,
									"rarities",
									"rarity"
								)
							},
							{
								key: tResults("stack-sizes.label"),
								value: editionWrappedText(
									tResults,
									item.stackSizes,
									"stack-sizes",
									"stackSize"
								)
							},
							item.translationKeys
								? {
										key: tResults("translation-keys.label"),
										value: editionWrappedText(
											tResults,
											item.translationKeys,
											"translation-keys",
											"translationKey"
										),
										isLarge: true
									}
								: undefined,
							{
								id: "added-versions",
								key: tResults("added-versions.label"),
								value: editionWrappedText(
									tResults,
									item.addedVersions,
									"added-versions",
									"version"
								)
							},
							item.removedVersions
								? {
										id: "removed-versions",
										key: tResults("removed-versions.label"),
										value: editionWrappedText(
											tResults,
											item.removedVersions,
											"removed-versions",
											"version"
										)
									}
								: undefined,
							{
								key: tResults("editions.label"),
								value: item.editions.map((edition) =>
									tResults("editions.value", { edition })
								)
							},
							{
								id: "cycles-count",
								key: tResults("cycles-count.label"),
								value: tResults("cycles-count.value", {
									count: item.cyclesCount
								})
							},
							{
								key: tResults("releases-count.label"),
								value: tResults("releases-count.value", {
									count: item.releasesCount
								})
							},
							{
								key: tResults(
									"first-production-released-on.label"
								),
								value: tResults(
									"first-production-released-on.value",
									{
										context: item.firstProductionReleasedOn
											? undefined
											: "upcoming",
										firstProductionReleasedOn:
											item.firstProductionReleasedOn
												? parseISO(
														item.firstProductionReleasedOn
													)
												: undefined
									}
								)
							}
						]}
						title={t("breadcrumb.short-name", {
							...item,
							context: item.isVariant ? "is-variant" : undefined
						})}
						variant="flat"
					/>
				</section>

				<section className={styles.releases}>
					<h2>{t("releases-heading")}</h2>

					{editionSections.length === 0 ? (
						<p>{t("releases-empty")}</p>
					) : (
						editionSections.map(({ edition, changelog }) => (
							<section className={styles.cycle} key={edition}>
								<h3 className={styles.cycleHeading}>
									{t("changelog.edition-heading", {
										edition
									})}
								</h3>

								<div className={styles.tableWrap}>
									<table className={styles.changelogTable}>
										<thead>
											<tr>
												<th>
													{t("changelog.version")}
												</th>
												<th>
													{t("changelog.changes")}
												</th>
												<th>
													{tResults("colors.label")}
												</th>
												<th>
													{tResults("rarities.label")}
												</th>
												<th>
													{tResults(
														"stack-sizes.label"
													)}
												</th>
												<th>
													{tResults(
														"translation-keys.label"
													)}
												</th>
											</tr>
										</thead>
										<tbody>
											{changelog.map((entry) => (
												<tr
													key={`${edition}:${entry.fromVersion}:${entry.toVersion}`}
												>
													<td>
														{versionText(entry)}
													</td>
													<td>
														{changesText(entry)}
													</td>
													<td>
														{entry.color
															? tResults(
																	"colors.value",
																	{
																		color: entry.color
																	}
																)
															: null}
													</td>
													<td>
														{tResults(
															"rarities.value",
															{
																rarity: entry.rarity
															}
														)}
													</td>
													<td>
														{tResults(
															"stack-sizes.value",
															{
																stackSize:
																	entry.stackSize
															}
														)}
													</td>
													<td>
														{entry.translationKey
															? tResults(
																	"translation-keys.value",
																	{
																		translationKey:
																			entry.translationKey
																	}
																)
															: null}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							</section>
						))
					)}
				</section>
			</article>
		</>
	);
}
