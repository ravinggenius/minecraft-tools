import classNames from "classnames";
import { ComponentProps } from "react";

import AppLink, { AppLinkHref } from "@/components/AppLink/AppLink";
import Badge from "@/components/Badge/Badge";
import Card from "@/components/Card/Card";

import styles from "./StatsCard.module.scss";

type Link = { href: string; text: string; isExternal: boolean };

type Range = { min: number; max: number };

interface KeyValuePair {
	id?: string;
	key: string;
	value: string | Array<string> | Link | Range;
	isHighlighted?: boolean;
	isLarge?: boolean;
}

const isLink = (value: KeyValuePair["value"]) =>
	typeof value === "object" &&
	"href" in value &&
	"text" in value &&
	"isExternal" in value;

const isRange = (value: KeyValuePair["value"]) =>
	typeof value === "object" && "min" in value && "max" in value;

function ValueDisplay({ value }: { value: KeyValuePair["value"] }) {
	if (Array.isArray(value)) {
		return value.map((v, index) => <Badge key={index}>{v}</Badge>);
	} else if (isLink(value)) {
		const { href, text, ...linkProps } = value;

		return (
			<AppLink {...linkProps} href={href as AppLinkHref<unknown>}>
				{text}
			</AppLink>
		);
	} else if (isRange(value)) {
		return `${value.min} - ${value.max}`;
	} else {
		return value;
	}
}

export default function StatsCard<HREF>({
	className,
	headingLevel = 2,
	pairs,
	...cardProps
}: Pick<
	ComponentProps<typeof Card<HREF>>,
	| "edition"
	| "headingLevel"
	| "href"
	| "isExternal"
	| "locale"
	| "title"
	| "variant"
> & {
	className?: string;
	pairs: Array<KeyValuePair | null | undefined>;
}) {
	return (
		<Card<HREF>
			{...cardProps}
			className={classNames(styles.root, className)}
			{...{ headingLevel }}
		>
			{pairs.length ? (
				<dl className={styles.list}>
					{pairs.filter(Boolean).map((pair) =>
						Array.isArray(pair.value) &&
						pair.value.length === 0 ? null : (
							<div
								className={styles.pair}
								data-highlight={pair.isHighlighted}
								data-size={pair.isLarge ? "large" : undefined}
								key={pair.id ?? pair.key}
							>
								<dt className={styles.key}>{pair.key}</dt>

								<dd
									className={styles.value}
									data-multiple={
										Array.isArray(pair.value) || undefined
									}
								>
									<ValueDisplay value={pair.value} />
								</dd>
							</div>
						)
					)}
				</dl>
			) : null}
		</Card>
	);
}

export type StatsCardProps<HREF> = ComponentProps<typeof StatsCard<HREF>>;
export type StatsCardHref<HREF> = StatsCardProps<HREF>["href"];
