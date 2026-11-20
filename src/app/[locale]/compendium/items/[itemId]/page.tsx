import { parseISO } from "date-fns";
import { Metadata } from "next";
import { notFound } from "next/navigation";

import BreadcrumbTrailPortal from "@/components/BreadcrumbTrail/BreadcrumbTrailPortal";
import StatsCard from "@/components/StatsCard/StatsCard";
import * as itemReleaseModel from "@/domains/item-release/model";
import { ITEM } from "@/domains/item/schema";
import { loadPageTranslations } from "@/i18n/server";
import { buildBreadcrumbsWithPrefix } from "@/library/breadcrumbs";
import { ensureParams, LOCALE_PARAMS as PARAMS } from "@/library/route-meta";

import styles from "./page.module.scss";

export const generateMetadata = async ({
	params
}: PageProps<"/[locale]/compendium/items/[itemId]">) => {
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
}: PageProps<"/[locale]/compendium/items/[itemId]">) {
	const { locale, itemId } = await ensureParams(
		PARAMS.extend({
			itemId: ITEM.shape.id
		}),
		params
	);

	const item = await itemReleaseModel.getNormalized(itemId);

	if (!item) {
		notFound();
	}

	const releases = await itemReleaseModel.listFlattenedByItemId(itemId);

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
			name: "itemId",
			value: itemId
		}
	]);

	const formatRange = (range: { from: string; to: string }) =>
		range.from === range.to ? range.from : `${range.from} – ${range.to}`;

	const editionWrappedRangeText = (
		value: typeof item.versionRanges
	): string | Array<string> => {
		if (!value) {
			return [];
		}

		const { bedrock, java, both } = value;

		if (bedrock ?? java) {
			return [
				bedrock
					? tResults("version-ranges.value", {
							context: "editioned",
							edition: "bedrock",
							range: formatRange(bedrock)
						})
					: null,
				java
					? tResults("version-ranges.value", {
							context: "editioned",
							edition: "java",
							range: formatRange(java)
						})
					: null
			].filter((entry): entry is string => Boolean(entry));
		}

		return both
			? tResults("version-ranges.value", { range: formatRange(both) })
			: [];
	};

	const editionWrappedCycleRangeText = (
		value: typeof item.cycleRanges
	): string | Array<string> => {
		if (!value) {
			return [];
		}

		const { bedrock, java, both } = value;

		if (bedrock ?? java) {
			return [
				bedrock
					? tResults("cycle-ranges.value", {
							context: "editioned",
							edition: "bedrock",
							range: formatRange(bedrock)
						})
					: null,
				java
					? tResults("cycle-ranges.value", {
							context: "editioned",
							edition: "java",
							range: formatRange(java)
						})
					: null
			].filter((entry): entry is string => Boolean(entry));
		}

		return both
			? tResults("cycle-ranges.value", { range: formatRange(both) })
			: [];
	};

	const cycles = new Map<
		string,
		{
			cycleName: string;
			firstProductionReleasedOn: string | null | undefined;
			releases: typeof releases;
		}
	>();

	for (const release of releases) {
		const key = release.cycleName;
		const existing = cycles.get(key);

		if (existing) {
			existing.releases.push(release);

			if (
				release.firstProductionReleasedOn &&
				(!existing.firstProductionReleasedOn ||
					release.firstProductionReleasedOn <
						existing.firstProductionReleasedOn)
			) {
				existing.firstProductionReleasedOn =
					release.firstProductionReleasedOn;
			}
		} else {
			cycles.set(key, {
				cycleName: release.cycleName,
				firstProductionReleasedOn: release.firstProductionReleasedOn,
				releases: [release]
			});
		}
	}

	const groupedCycles = Array.from(cycles.values()).sort((a, b) => {
		if (a.firstProductionReleasedOn && b.firstProductionReleasedOn) {
			return a.firstProductionReleasedOn.localeCompare(
				b.firstProductionReleasedOn
			);
		}

		if (a.firstProductionReleasedOn) {
			return -1;
		}

		if (b.firstProductionReleasedOn) {
			return 1;
		}

		return a.cycleName.localeCompare(b.cycleName);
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
							item.color
								? {
										key: tResults("color.label"),
										value: tResults("color.value", {
											color: item.color
										})
									}
								: undefined,
							{
								key: tResults("rarity.label"),
								value: tResults("rarity.value", {
									rarity: item.rarity
								})
							},
							{
								key: tResults("stack-size.label"),
								value: tResults("stack-size.value", {
									count: item.stackSize
								})
							},
							item.translationKey
								? {
										key: tResults("translation-key.label"),
										value: tResults(
											"translation-key.value",
											{
												translationKey:
													item.translationKey
											}
										),
										isLarge: true
									}
								: undefined,
							{
								id: "version-ranges",
								key: tResults("version-ranges.label"),
								value: editionWrappedRangeText(
									item.versionRanges
								)
							},
							{
								id: "cycle-ranges",
								key: tResults("cycle-ranges.label"),
								value: editionWrappedCycleRangeText(
									item.cycleRanges
								)
							},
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

					{groupedCycles.length === 0 ? (
						<p>{t("releases-empty")}</p>
					) : (
						groupedCycles.map((cycle) => (
							<section
								className={styles.cycle}
								key={cycle.cycleName}
							>
								<h3 className={styles.cycleHeading}>
									{t("cycle-heading", {
										cycleName: cycle.cycleName
									})}
								</h3>

								<ul className={styles.releaseList}>
									{cycle.releases.map((release) => (
										<li
											className={styles.releaseItem}
											key={release.id}
										>
											<p className={styles.releaseMeta}>
												<span>
													{tResults("edition.value", {
														edition: release.edition
													})}
												</span>
												<span>
													{tResults("version.value", {
														version: release.version
													})}
												</span>
												<span>
													{tResults(
														"first-production-released-on.value",
														{
															context:
																release.firstProductionReleasedOn
																	? undefined
																	: "upcoming",
															firstProductionReleasedOn:
																release.firstProductionReleasedOn
																	? parseISO(
																			release.firstProductionReleasedOn
																		)
																	: undefined
														}
													)}
												</span>
											</p>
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
