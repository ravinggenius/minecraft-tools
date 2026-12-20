import Anchor, { AnchorHref, AnchorProps } from "@/components/Anchor/Anchor";
import { loadPageTranslations } from "@/i18n/server";
import { SupportedLocale } from "@/i18n/settings";

import styles from "./TableOfContents.module.scss";

export interface TableOfContentsEntry {
	href: AnchorHref<SupportedLocale>;
	text: AnchorProps<SupportedLocale>["children"];
}

export default async function TableOfContents({
	className,
	description,
	entries,
	locale
}: {
	className?: string;
	description: string;
	entries: Array<TableOfContentsEntry>;
	locale: SupportedLocale;
}) {
	const { t } = await loadPageTranslations(
		locale,
		"component-table-of-contents"
	);

	return (
		<nav aria-label={t("label")} {...{ className }}>
			<p>{description}</p>

			{entries.length ? (
				<ol className={styles.list}>
					{entries.map(({ href, text }) => (
						<li className={styles.item} key={href.toString()}>
							<Anchor {...{ href }} variant="inline">
								{text}
							</Anchor>
						</li>
					))}
				</ol>
			) : null}
		</nav>
	);
}
