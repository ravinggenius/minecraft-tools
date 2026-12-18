import { standardSchemaValidators } from "@tanstack/react-form";
import {
	createServerValidate,
	ServerValidateError
} from "@tanstack/react-form-nextjs";
import { ZodError, type ZodType } from "zod/v4";

import { extractLocaleFromRequest, loadPageTranslations } from "@/i18n/server";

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

const formStateFromIssues = (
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
 * Converts errors thrown while handling a validated form into the same state
 * shape TanStack Form uses for server validation errors.
 */
export const formStateFromError = async (
	error: unknown,
	values: unknown
): Promise<ServerFormState> => {
	if (error instanceof CodedError) {
		const locale = await extractLocaleFromRequest();
		const { t } = await loadPageTranslations(locale, "coded-error");
		const message = t(error.code);
		const path = formatFieldPath(error.path ?? []);

		return formStateFrom(
			values,
			path ? [] : [message],
			path ? { [path]: [message] } : {}
		);
	}

	if (error instanceof ZodError) {
		return formStateFromIssues(error.issues, values);
	}

	throw error;
};

/**
 * Decodes and validates submitted form data on the server.
 *
 * `createServerValidate` stores validation issues in TanStack's server error
 * map, while the parsed output is captured separately so actions persist the
 * schema's transformed values (trimmed strings, coerced numbers, and so on).
 */
export const validateFormData = async <T>(
	schema: ZodType<T>,
	formData: FormData
) => {
	let data: T | undefined;
	let validationError: ZodError | undefined;

	const serverValidate = createServerValidate({
		onServerValidate: async ({ value }) => {
			const normalized = replaceEmptyString(value);
			const result = await schema.safeParseAsync(normalized);

			if (result.success) {
				data = result.data;

				return undefined;
			}

			validationError = result.error;

			return standardSchemaValidators.validateAsync(
				{ value: normalized, validationSource: "form" },
				schema
			);
		}
	});

	try {
		const values = await serverValidate(formData);

		if (data === undefined) {
			throw new Error(
				"Server validation finished without parsing the form data."
			);
		}

		return { success: true as const, data, values };
	} catch (error: unknown) {
		if (error instanceof ServerValidateError) {
			const state = validationError
				? formStateFromIssues(
						validationError.issues,
						(error.formState as ServerFormState).values
					)
				: (error.formState as ServerFormState);

			return { success: false as const, state };
		}

		throw error;
	}
};
