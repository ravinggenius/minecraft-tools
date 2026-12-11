import classNames from "classnames";
import { ComponentProps } from "react";

import { Interactive } from "@/components/_/interactive/interactive";
import AppLink, { AppLinkProps } from "@/components/AppLink/AppLink";

import styles from "./Anchor.module.scss";

export default function Anchor<HREF>({
	children,
	className,
	variant,
	...linkProps
}: AppLinkProps<HREF> &
	Interactive & {
		children: string;
		className?: string;
	}) {
	return (
		<AppLink
			{...linkProps}
			className={classNames(styles.anchor, className)}
			data-variant={variant}
		>
			{children}
		</AppLink>
	);
}

export type AnchorProps<HREF> = ComponentProps<typeof Anchor<HREF>>;
export type AnchorHref<HREF> = AnchorProps<HREF>["href"];
