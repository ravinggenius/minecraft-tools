import { Metadata } from "next";
import { notFound } from "next/navigation";

import { editionWrappedText } from "@/app/[locale]/command/item-releases/edition-wrapped";
import {
	buildDetailChangelog,
	DetailChangeField,
	DetailChangelogEntry
} from "@/app/[locale]/compendium/items/[itemIdentityId]/page.utilities";
import ActionButton from "@/components/ActionButton/ActionButton";
import BreadcrumbTrailPortal from "@/components/BreadcrumbTrail/BreadcrumbTrailPortal";
import StatsCard from "@/components/StatsCard/StatsCard";
import { ITEM_IDENTITY } from "@/domains/item-identity/schema";
import * as itemReleaseModel from "@/domains/item-release/model";
import {
	FlattenedItemRelease,
	NormalizedItemRelease
} from "@/domains/item-release/schema";
import { loadPageTranslations } from "@/i18n/server";
import {
	confirmAuthorization,
	enforceAuthorization
} from "@/library/authorization";
import { buildBreadcrumbsWithPrefix } from "@/library/breadcrumbs";
import { ensureParams, LOCALE_PARAMS as PARAMS } from "@/library/route-meta";

import deleteItemReleaseAction from "./_actions/delete-item-release-action";
import styles from "./page.module.scss";

export const generateMetadata = async ({
	params
}: PageProps<"/[locale]/command/item-releases/[itemIdentityId]">) => {
	const { locale } = await ensureParams(PARAMS, params);

	const { t } = await loadPageTranslations(
		locale,
		"page-command-item-releases-show",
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
}: PageProps<"/[locale]/command/item-releases/[itemIdentityId]">) {
	const { locale, itemIdentityId } = await ensureParams(
		PARAMS.extend({
			itemIdentityId: ITEM_IDENTITY.shape.id
		}),
		params
	);

	await enforceAuthorization(["read", "any", "item-release"]);

	const [item, releases] = await Promise.all([
		itemReleaseModel.getNormalized(itemIdentityId),
		itemReleaseModel.listFlattenedByItemIdentityId(itemIdentityId)
	]);

	if (!item) {
		notFound();
	}

	const canDestroy = await confirmAuthorization([
		"destroy",
		"any",
		"item-release"
	]);

	const { t } = await loadPageTranslations(
		locale,
		"page-command-item-releases-show",
		{
			keyPrefix: "content"
		}
	);

	const { t: tResults } = await loadPageTranslations(
		locale,
		"page-component-compendium-items-results"
	);

	const crumbs = await buildBreadcrumbsWithPrefix(locale, [
		{ name: "command" },
		{ name: "item-releases" },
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

	const changeValue = (
		entry: DetailChangelogEntry,
		field: DetailChangeField
	) => {
		switch (field) {
			case "color":
				return entry.color
					? tResults("colors.value", { color: entry.color })
					: null;
			case "rarity":
				return tResults("rarities.value", { rarity: entry.rarity });
			case "stackSize":
				return tResults("stack-sizes.value", {
					stackSize: entry.stackSize
				});
			case "translationKey":
				return entry.translationKey
					? tResults("translation-keys.value", {
							translationKey: entry.translationKey
						})
					: null;
		}
	};

	const changesText = (entry: DetailChangelogEntry) => {
		const changes = entry.changes
			.map((field) => {
				const value = changeValue(entry, field);
				return value
					? t(`changelog.change-${field}` as never, { value })
					: null;
			})
			.filter((value): value is string => Boolean(value));

		return entry.isInitial
			? [t("changelog.change-added"), ...changes].join(": ")
			: changes.join(", ");
	};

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
								})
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
										)
									}
								: undefined
						]}
					/>

					{canDestroy ? (
						<ActionButton
							action={deleteItemReleaseAction(itemIdentityId)}
							label={t("delete-cta.label")}
							variant="inline"
						/>
					) : null}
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
											</tr>
										</thead>
										<tbody>
											{changelog.map((entry) => (
												<tr
													key={`${edition}:${entry.fromVersion}:${entry.toVersion}`}
												>
													<td>{entry.fromVersion}</td>
													<td>
														{changesText(entry)}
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
