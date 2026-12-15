import type { Feedback } from "@/components/FeedbackList/FeedbackList";

/**
 * Validation causes ordered from the most recent, field-specific validation to
 * the oldest. Only the first cause that produced errors is rendered so a stale
 * submission/server error is never shown next to a fresh client error.
 */
export const VALIDATION_CAUSES = [
	"onChange",
	"onBlur",
	"onMount",
	"onSubmit",
	"onServer",
	"onDynamic"
] as const;

/**
 * Normalises the error value stored under a validation cause into the messages
 * that should be displayed.
 */
export const messagesFrom = (error: unknown): Array<string> => {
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
 * Picks the newest validation cause that produced errors and converts them to
 * display feedback. Showing every entry in an error map can render the same
 * problem under several causes, and can keep a server error visible after the
 * user has already produced a newer client error.
 *
 * `parse` extracts messages from a single cause, so callers can add their own
 * handling (for example, ignoring errors already rendered by a mounted field)
 * without duplicating the cause ordering and deduplication logic.
 */
export const feedbackFromErrorMap = (
	errorMap: unknown,
	parse: (error: unknown) => Array<string> = messagesFrom
): Array<Feedback> => {
	const map = errorMap as Record<string, unknown> | undefined;

	for (const cause of VALIDATION_CAUSES) {
		const error = map?.[cause];

		if (!error) continue;

		const messages = parse(error);

		if (messages.length) {
			return Array.from(new Set(messages)).map((message) => ({
				message,
				type: "negative"
			}));
		}
	}

	return [];
};
