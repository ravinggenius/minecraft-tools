import { AnyFieldMeta } from "@tanstack/form-core";

import { Feedback } from "@/components/FeedbackList/FeedbackList";

/**
 * Validation causes ordered from the most recent, field-specific validation to
 * the oldest. Only the first cause that produced errors is rendered so a stale
 * submission/server error is never shown next to a fresh client error.
 */
const VALIDATION_CAUSES = [
	"onChange",
	"onBlur",
	"onMount",
	"onSubmit",
	"onServer",
	"onDynamic"
] as const;

const messagesFrom = (error: unknown): Array<string> => {
	if (typeof error === "string") {
		return error ? [error] : [];
	}

	if (Array.isArray(error)) {
		return error.flatMap(messagesFrom);
	}

	if (
		error &&
		typeof error === "object" &&
		"message" in error &&
		typeof error.message === "string"
	) {
		return [error.message];
	}

	return [];
};

/**
 * Picks the most recent validation cause that has errors and converts them to
 * display feedback. Showing every entry in `meta.errors` can render the same
 * problem under several causes, and can keep a server error visible after the
 * user has already produced a newer client error.
 */
export const fieldFeedback = (meta: AnyFieldMeta): Array<Feedback> => {
	const errorMap = meta.errorMap ?? {};

	for (const cause of VALIDATION_CAUSES) {
		const messages = messagesFrom(errorMap[cause]);

		if (messages.length) {
			return Array.from(new Set(messages)).map((message) => ({
				message,
				type: "negative"
			}));
		}
	}

	return [];
};
