import type { AnyFieldMeta } from "@tanstack/form-core";

import { feedbackFromErrorMap } from "@/library/form-feedback";

/**
 * Converts a field's validation metadata into display feedback, showing only
 * the most recent validation cause that has errors.
 */
export const fieldFeedback = (meta: AnyFieldMeta) =>
	feedbackFromErrorMap(meta.errorMap);
