"use client";

import classNames from "classnames";

import Button from "@/components/Button/Button";
import useClipboard, { ClipboardStatus } from "@/hooks/use-clipboard";
import { useTranslation } from "@/i18n/client";

import styles from "./Sample.module.scss";
import { Name } from "./schema";

export default function Sample({
	children,
	className,
	name
}: {
	children: string;
	className?: string;
	name: Name;
}) {
	const { t } = useTranslation("page-design-system-typography");
	const { announcementId, copy, status } = useClipboard();

	const message = (
		{
			copied: t("content.copy-success"),
			failed: t("content.copy-failure"),
			idle: undefined
		} satisfies Record<ClipboardStatus, string | undefined>
	)[status];

	return (
		<div className={classNames(styles.example, className)}>
			<Button
				onClick={() => {
					void copy(`@include typography.${name}();`);
				}}
				variant="secondary"
			>
				{children}
			</Button>

			<span aria-live="polite" className={styles.status}>
				{message ? <span key={announcementId}>{message}</span> : null}
			</span>
		</div>
	);
}
