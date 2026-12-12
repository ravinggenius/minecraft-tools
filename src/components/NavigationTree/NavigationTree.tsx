import classNames from "classnames";
import { ComponentProps } from "react";

import Anchor from "@/components/Anchor/Anchor";
import { Resource } from "@/components/SiteDeck/schemas";
import { loadPageTranslations } from "@/i18n/server";
import { SupportedLocale } from "@/i18n/settings";

import styles from "./NavigationTree.module.scss";

async function Branch({
	branch,
	keyPrefix,
	locale
}: {
	branch: Resource;
	keyPrefix: string;
	locale: SupportedLocale;
}) {
	const { t } = await loadPageTranslations(locale, "component-site-deck");

	return (
		<li
			className={styles.branch}
			data-children={Boolean(branch.children?.length)}
		>
			<Anchor
				className={styles.leaf}
				href={
					branch.href({ locale }) as ComponentProps<
						typeof Anchor
					>["href"]
				}
				variant="inline"
			>
				{t(`${keyPrefix}.${branch.key}.label`)}
			</Anchor>

			{branch.children?.length ? (
				<NavigationTree
					{...{ locale }}
					branches={branch.children}
					keyPrefix={`${keyPrefix}.${branch.key}.children`}
				/>
			) : null}
		</li>
	);
}

export default function NavigationTree({
	branches,
	className,
	keyPrefix = "navigation-tree",
	locale
}: {
	branches: Array<Resource>;
	className?: string;
	keyPrefix?: string;
	locale: SupportedLocale;
}) {
	return (
		<ol className={classNames(styles.tree, className)}>
			{branches.map((branch) => (
				<Branch {...{ branch, keyPrefix, locale }} key={branch.key} />
			))}
		</ol>
	);
}
