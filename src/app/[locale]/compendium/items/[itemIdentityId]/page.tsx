import { parseISO } from "date-fns";
import { Metadata } from "next";
import { notFound } from "next/navigation";

import BreadcrumbTrailPortal from "@/components/BreadcrumbTrail/BreadcrumbTrailPortal";
import StatsCard from "@/components/StatsCard/StatsCard";
import { ITEM_IDENTITY } from "@/domains/item-identity/schema";
import * as itemReleaseModel from "@/domains/item-release/model";
import {
	EditionWrapped,
	FlattenedItemRelease,
	NormalizedItemRelease
} from "@/domains/item-release/schema";
import { loadPageTranslations } from "@/i18n/server";
import { buildBreadcrumbsWithPrefix } from "@/library/breadcrumbs";
import { ensureParams, LOCALE_PARAMS as PARAMS } from "@/library/route-meta";

import styles from "./page.module.scss";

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

type DetailRange = {
	fromVersion: string;
	toVersion: string;
	color: string | null;
	rarity: string;
	stackSize: number;
	translationKey: string | null;
};

const sameDetails = (range: DetailRange, release: FlattenedItemRelease) =>
	range.color === (release.color ?? null) &&
	range.rarity === release.rarity &&
	range.stackSize === release.stackSize &&
	range.translationKey === (release.translationKey ?? null);

const groupDetailRanges = (releases: ReadonlyArray<FlattenedItemRelease>) => {
	const ranges: Array<DetailRange> = [];

	for (const release of releases) {
		const last = ranges[ranges.length - 1];

		if (last && sameDetails(last, release)) {
			last.toVersion = release.version;
		} else {
			ranges.push({
				fromVersion: release.version,
				toVersion: release.version,
				color: release.color ?? null,
				rarity: release.rarity,
				stackSize: release.stackSize,
				translationKey: release.translationKey ?? null
			});
		}
	}

	return ranges;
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
			ranges: groupDetailRanges(editionReleases)
		}));

	const versionRangeText = (range: DetailRange) =>
		range.fromVersion === range.toVersion
			? t("detail-range.version-single", { version: range.fromVersion })
			: t("detail-range.version-range", {
					from: range.fromVersion,
					to: range.toVersion
				});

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
						editionSections.map(({ edition, ranges }) => (
							<section className={styles.cycle} key={edition}>
								<h3 className={styles.cycleHeading}>
									{t("detail-range.heading", { edition })}
								</h3>

								<ul className={styles.releaseList}>
									{ranges.map((range, index) => (
										<li
											className={styles.releaseItem}
											key={`${edition}:${index}`}
										>
											<p className={styles.releaseMeta}>
												<strong>
													{versionRangeText(range)}
												</strong>
											</p>
											<dl
												className={
													styles.releaseDetails
												}
											>
												{range.color ? (
													<div>
														<dt>
															{tResults(
																"colors.label"
															)}
														</dt>
														<dd>
															{tResults(
																"colors.value",
																{
																	color: range.color
																}
															)}
														</dd>
													</div>
												) : null}
												<div>
													<dt>
														{tResults(
															"rarities.label"
														)}
													</dt>
													<dd>
														{tResults(
															"rarities.value",
															{
																rarity: range.rarity
															}
														)}
													</dd>
												</div>
												<div>
													<dt>
														{tResults(
															"stack-sizes.label"
														)}
													</dt>
													<dd>
														{tResults(
															"stack-sizes.value",
															{
																stackSize:
																	range.stackSize
															}
														)}
													</dd>
												</div>
												{range.translationKey ? (
													<div>
														<dt>
															{tResults(
																"translation-keys.label"
															)}
														</dt>
														<dd>
															{tResults(
																"translation-keys.value",
																{
																	translationKey:
																		range.translationKey
																}
															)}
														</dd>
													</div>
												) : null}
											</dl>
										</li>
									))}
								</ul>
							</section>
						))
					)}
				</section>
			</article>
		</>
	);
}
