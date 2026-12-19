"use client";

import useClipboard, { ClipboardStatus } from "@/hooks/use-clipboard";
import { useTranslation } from "@/i18n/client";

import { Hue, Lightness } from "./schema";
import styles from "./Swatch.module.scss";

export default function Swatch({
	className,
	hue,
	lightness
}: {
	className?: string;
	hue: Hue;
	lightness: Lightness;
}) {
	const { t } = useTranslation("page-design-system-palette");
	const { announcementId, copy, status } = useClipboard();

	const color = `--color-${hue}-${lightness.toString().padStart(3, "0")}`;

	const message = (
		{
			copied: t("content.copy-success"),
			failed: t("content.copy-failure"),
			idle: undefined
		} satisfies Record<ClipboardStatus, string | undefined>
	)[status];

	return (
		<figure {...{ className }} tabIndex={0}>
			<div
				className={styles.swatch}
				onClick={() => {
					void copy(`var(${color})`);
				}}
				style={{
					backgroundColor: `var(${color})`
				}}
			/>

			<figcaption className={styles.caption}>
				{lightness}

				<span aria-live="polite" className={styles.status}>
					{message ? (
						<span key={announcementId}>{message}</span>
					) : null}
				</span>
			</figcaption>
		</figure>
	);
}
