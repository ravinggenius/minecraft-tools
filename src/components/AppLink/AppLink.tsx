import Link, { LinkProps } from "next/link";
import { ComponentProps, ReactNode } from "react";

import { isSafeHref } from "@/library/safe-href";

/**
 * Renders a Next.js `Link` for internal destinations and a plain anchor for
 * external ones. External links open in a new tab with a safe `rel`.
 *
 * The href can originate from the database or an admin form, so unsafe schemes
 * fall back to plain text instead of being rendered as a navigable link.
 */
export default function AppLink<HREF>({
	children,
	className,
	href,
	isExternal = false,
	...props
}: Omit<ComponentProps<"a">, "href" | keyof LinkProps<unknown>> &
	LinkProps<HREF> & {
		children: ReactNode;
		isExternal?: boolean;
	}) {
	const targetHref =
		typeof href === "string" ? href : (href.href ?? href.pathname ?? "");

	if (!isSafeHref(targetHref)) {
		return <>{children}</>;
	}

	if (isExternal) {
		const {
			as: _as,
			legacyBehavior: _legacyBehavior,
			locale: _locale,
			onNavigate: _onNavigate,
			passHref: _passHref,
			prefetch: _prefetch,
			replace: _replace,
			scroll: _scroll,
			shallow: _shallow,
			transitionTypes: _transitionTypes,
			...anchorProps
		} = props;

		return (
			<a
				{...anchorProps}
				className={className}
				href={targetHref}
				rel="noopener noreferrer"
				target="_blank"
			>
				{children}
			</a>
		);
	}

	return (
		<Link {...props} className={className} href={href}>
			{children}
		</Link>
	);
}

export type AppLinkProps<HREF> = ComponentProps<typeof AppLink<HREF>>;
export type AppLinkHref<HREF> = AppLinkProps<HREF>["href"];
