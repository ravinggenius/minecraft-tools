import classNames from "classnames";
import { ComponentProps, ElementType, ReactNode } from "react";

import AppLink, { AppLinkProps } from "@/components/AppLink/AppLink";
import { loadPageTranslations } from "@/i18n/server";
import { SupportedLocale } from "@/i18n/settings";

import styles from "./Card.module.scss";

export type CardHeadingLevel = 2 | 3 | 4 | 5 | 6;

export default async function Card<HREF>({
	children,
	className,
	edition,
	headingLevel = 3,
	href,
	isExternal,
	locale,
	title,
	variant
}: {
	children: ReactNode;
	className?: string;
	edition?: "bedrock" | "java";
	headingLevel?: CardHeadingLevel;
	locale: SupportedLocale;
	title?: string;
	variant: "flat" | "low" | "high";
} & Partial<Pick<AppLinkProps<HREF>, "href" | "isExternal">>) {
	const { t } = await loadPageTranslations(locale, "component-card");

	const Heading: ElementType<{ children?: ReactNode; className?: string }> =
		`h${headingLevel}` as const;

	return (
		<div
			className={classNames(styles.card, className)}
			data-variant={variant}
		>
			{title ? (
				<header className={styles.header}>
					<Heading className={styles.title}>
						{href ? (
							<AppLink {...{ href, isExternal }}>{title}</AppLink>
						) : (
							title
						)}
					</Heading>
				</header>
			) : null}

			{edition ? (
				<span className={styles.edition} data-edition={edition}>
					{t("edition", { context: edition })}
				</span>
			) : null}

			{children}
		</div>
	);
}

export type CardProps<HREF> = ComponentProps<typeof Card<HREF>>;
export type CardHref<HREF> = CardProps<HREF>["href"];
