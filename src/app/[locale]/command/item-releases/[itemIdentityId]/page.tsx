import { Metadata } from "next";
import { notFound } from "next/navigation";

import ItemReleaseChangelog from "@/app/[locale]/_shared/item-release/changelog";
import ItemIdentityDetails from "@/app/[locale]/_shared/item-release/details";
import ActionButton from "@/components/ActionButton/ActionButton";
import BreadcrumbTrailPortal from "@/components/BreadcrumbTrail/BreadcrumbTrailPortal";
import { ITEM_IDENTITY } from "@/domains/item-identity/schema";
import * as itemReleaseModel from "@/domains/item-release/model";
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

	const [itemResult, releasesResult] = await Promise.allSettled([
		itemReleaseModel.getNormalized(itemIdentityId),
		itemReleaseModel.listFlattenedByItemIdentityId(itemIdentityId)
	]);

	if (itemResult.status === "rejected") {
		throw itemResult.reason;
	}

	const item = itemResult.value;

	if (!item) {
		notFound();
	}

	if (releasesResult.status === "rejected") {
		throw releasesResult.reason;
	}

	const releases = releasesResult.value;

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

	return (
		<>
			<BreadcrumbTrailPortal {...{ crumbs }} />

			<article className={styles.root}>
				<ItemIdentityDetails
					item={item}
					locale={locale}
					t={t}
					tResults={tResults}
				>
					{canDestroy ? (
						<ActionButton
							action={deleteItemReleaseAction(itemIdentityId)}
							label={t("delete-cta.label")}
							variant="inline"
						/>
					) : null}
				</ItemIdentityDetails>

				<ItemReleaseChangelog
					releases={releases}
					t={t}
					tResults={tResults}
				/>
			</article>
		</>
	);
}
