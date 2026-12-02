import { Metadata } from "next";
import { notFound } from "next/navigation";

import ItemReleaseChangelog from "@/app/[locale]/_shared/item-release/changelog";
import ItemIdentityDetails from "@/app/[locale]/_shared/item-release/details";
import BreadcrumbTrailPortal from "@/components/BreadcrumbTrail/BreadcrumbTrailPortal";
import { ITEM_IDENTITY } from "@/domains/item-identity/schema";
import * as itemReleaseModel from "@/domains/item-release/model";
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

	return (
		<>
			<BreadcrumbTrailPortal {...{ crumbs }} />

			<article className={styles.root}>
				<ItemIdentityDetails
					item={item}
					locale={locale}
					t={t}
					tResults={tResults}
				/>

				<ItemReleaseChangelog
					releases={releases}
					t={t}
					tResults={tResults}
				/>
			</article>
		</>
	);
}
