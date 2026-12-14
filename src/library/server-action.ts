import type { AnyFormApi } from "@tanstack/react-form";
import { reform } from "reformdata";
import { ZodType } from "zod/v4";

/**
 * The subset of TanStack Form state that a server action can return to the
 * client. The client merges it back into the form with `mergeForm`, so server
 * validation participates in the normal error lifecycle.
 */
export type ServerFormState = Pick<
	AnyFormApi["state"],
	"values" | "errors" | "errorMap"
>;

export type ServerAction = (formData: FormData) => Promise<unknown>;

const replaceEmptyString = (value: unknown) => {
	if (Array.isArray(value)) {
		return value.map<unknown>(replaceEmptyString);
	}

	if (value && typeof value === "object") {
		return Object.entries(value).reduce(
			(memo, [k, v]): Record<string, unknown> => ({
				...memo,
				[k]: replaceEmptyString(v)
			}),
			{}
		);
	}

	return value === "" ? undefined : value;
};

export const normalizeFormData = <T>(schema: ZodType<T>, data: FormData) => {
	const structured = reform(data);
	const options = replaceEmptyString(structured);

	return schema.safeParseAsync(options);
};
