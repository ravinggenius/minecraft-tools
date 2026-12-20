import { ReactNode } from "react";

import StatsCard from "@/components/StatsCard/StatsCard";
import { NormalizedItemRelease } from "@/domains/item-release/schema";
import { SupportedLocale } from "@/i18n/settings";

import styles from "./details.module.scss";
import { buildItemDetailPairs } from "./details.utilities";
import { Translate } from "./translate";

export default function ItemIdentityDetails({
	children,
	item,
	locale,
	t,
	tResults
}: {
	children?: ReactNode;
	item: NormalizedItemRelease;
	locale: SupportedLocale;
	t: Translate;
	tResults: Translate;
}) {
	const pairs = buildItemDetailPairs(item, tResults);

	return (
		<section className={styles.details}>
			<h2>{t("details-heading")}</h2>

			<StatsCard
				{...{ locale }}
				headingLevel={3}
				pairs={pairs}
				title={t("breadcrumb.short-name", {
					...item,
					context: item.isVariant ? "is-variant" : undefined
				})}
				variant="flat"
			/>

			{children}
		</section>
	);
}
