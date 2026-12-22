"use client";

import { useCallback, useEffect, useState } from "react";

const RESET_DELAY_MS = 2000;

export type ClipboardStatus = "idle" | "copied" | "failed";

type ClipboardFeedback = {
	announcementId: number;
	status: ClipboardStatus;
};

export default function useClipboard() {
	const [feedback, setFeedback] = useState<ClipboardFeedback>({
		announcementId: 0,
		status: "idle"
	});

	useEffect(() => {
		if (feedback.status === "idle") return;

		const timeout = setTimeout(() => {
			setFeedback((current) =>
				current.announcementId === feedback.announcementId
					? { ...current, status: "idle" }
					: current
			);
		}, RESET_DELAY_MS);

		return () => clearTimeout(timeout);
	}, [feedback]);

	const copy = useCallback(async (text: string) => {
		const announce = (status: ClipboardStatus) => {
			setFeedback((current) => ({
				announcementId: current.announcementId + 1,
				status
			}));
		};

		if (
			typeof navigator === "undefined" ||
			!navigator.clipboard?.writeText
		) {
			announce("failed");

			return false;
		}

		try {
			await navigator.clipboard.writeText(text);
			announce("copied");

			return true;
		} catch {
			announce("failed");

			return false;
		}
	}, []);

	return { ...feedback, copy };
}
