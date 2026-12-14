import { standardSchemaValidators } from "@tanstack/react-form";
import {
	createServerValidate,
	ServerValidateError
} from "@tanstack/react-form-nextjs";
import { ZodError, type ZodType } from "zod/v4";

import CodedError from "./coded-error";
import type { ServerFormState } from "./server-action";

const replaceEmptyString = (value: unknown): unknown => {
	if (Array.isArray(value)) {
		return value.map<unknown>(replaceEmptyString);
	}

	if (value && typeof value === "object") {
		return Object.entries(value).reduce(
			(memo, [key, entry]): Record<string, unknown> => ({
				...memo,
				[key]: replaceEmptyString(entry)
			}),
			{}
		);
	}

	return value === "" ? undefined : value;
};

/**
 * TanStack Form addresses nested values with bracket notation for arrays, so
 * server errors line up with the field names rendered by `AppField`.
 */
const formatFieldPath = (path: ReadonlyArray<PropertyKey>): string =>
	path.reduce<string>((memo, segment) => {
		if (typeof segment === "number") {
			return `${memo}[${segment}]`;
		}

		const key = String(segment);

		return memo ? `${memo}.${key}` : key;
	}, "");

const formStateFrom = (
	values: unknown,
	formMessages: ReadonlyArray<string>,
	fields: Readonly<Record<string, ReadonlyArray<string>>>
): ServerFormState => ({
	values,
	errors: [...formMessages],
	errorMap: {
		onServer: {
			form:
				formMessages.length === 0
					? undefined
					: formMessages.length === 1
						? formMessages[0]
						: [...formMessages],
			fields
		}
	}
});

export const formStateFromIssues = (
	issues: ReadonlyArray<{
		message: string;
		path?: ReadonlyArray<PropertyKey> | undefined;
	}>,
	values: unknown
): ServerFormState => {
	const formMessages: Array<string> = [];
	const fields: Record<string, Array<string>> = {};

	for (const issue of issues) {
		const path = formatFieldPath(issue.path ?? []);

		if (!path) {
			formMessages.push(issue.message);
			continue;
		}

		fields[path] = [...(fields[path] ?? []), issue.message];
	}

	return formStateFrom(values, formMessages, fields);
};

/**
 * Maps errors thrown while handling a submitted form into a serialisable
 * response for the client.
 */
export const formStateFromError = (error: unknown) => {
	if (error instanceof CodedError) {
		return error.toJson();
	}

	if (error instanceof ZodError) {
		return { issues: error.issues };
	}

	throw error;
};
