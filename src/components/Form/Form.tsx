"use client";

import { AnyFormApi, useSelector } from "@tanstack/react-form";
import classNames from "classnames";
import NextForm from "next/form";
import { ComponentProps, forwardRef, ReactElement, Ref, useState } from "react";
import { ZodError } from "zod/v4";

import Debug from "@/components/Debug/Debug";
import FeedbackList, { Feedback } from "@/components/FeedbackList/FeedbackList";
import Field from "@/components/Field/Field";
import SubmitButton from "@/components/SubmitButton/SubmitButton";
import { CodedErrorAttrs } from "@/library/coded-error";
import type { ServerAction } from "@/library/server-action";

import styles from "./Form.module.scss";

interface FormFeedback {
	_?: Array<Feedback> | undefined;
	[Field: string]: Array<Feedback> | undefined;
}

const formatFieldPath = (path: ReadonlyArray<PropertyKey>) =>
	path.reduce<string>((memo, segment) => {
		if (typeof segment === "number") {
			return `${memo}[${segment}]`;
		}

		const key = String(segment);

		return memo ? `${memo}.${key}` : key;
	}, "");

export const extractFeedbackFrom = (error: unknown) => {
	if (
		"code" in (error as CodedErrorAttrs) &&
		"path" in (error as CodedErrorAttrs)
	) {
		return {
			[formatFieldPath((error as CodedErrorAttrs).path!) || "_"]: [
				{
					message: (error as CodedErrorAttrs).code,
					type: "negative"
				}
			]
		} satisfies FormFeedback;
	} else if ("code" in (error as Pick<CodedErrorAttrs, "code">)) {
		return {
			_: [
				{
					message: (error as Pick<CodedErrorAttrs, "code">).code,
					type: "negative"
				}
			]
		} satisfies FormFeedback;
	} else if ("issues" in (error as ZodError)) {
		return (error as ZodError).issues.reduce<FormFeedback>(
			(memo, issue) => {
				const pathKey = formatFieldPath(issue.path) || "_";

				return {
					...memo,
					[pathKey]: [
						...(memo[pathKey] ?? []),
						{ message: issue.message, type: "negative" }
					]
				};
			},
			{}
		);
	} else if ("message" in (error as Error)) {
		return {
			_: [{ message: (error as Error).message, type: "negative" }]
		} satisfies FormFeedback;
	} else {
		return {} satisfies FormFeedback;
	}
};

const FORM_ERROR_CAUSES = [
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
 * Standard-schema form validators return a record of field paths to issues.
 * Errors for mounted fields are rendered by those fields already, so only
 * paths without a matching field (including the empty, form-level path) are
 * returned here.
 */
const formMessagesFrom = (error: unknown, form: AnyFormApi): Array<string> => {
	if (typeof error === "string") {
		return error ? [error] : [];
	}

	if (Array.isArray(error)) {
		return error.flatMap((entry) => formMessagesFrom(entry, form));
	}

	if (!error || typeof error !== "object") {
		return [];
	}

	if ("message" in error) {
		return messagesFrom(error);
	}

	return Object.entries(error).flatMap(([path, issues]) =>
		path && form.getFieldMeta(path) ? [] : formMessagesFrom(issues, form)
	);
};

const formFeedback = (form: AnyFormApi, errorMap: unknown): Array<Feedback> => {
	const map = errorMap as Record<string, unknown> | undefined;

	for (const cause of FORM_ERROR_CAUSES) {
		const error = map?.[cause];

		if (!error) continue;

		const formError =
			typeof error === "object" && "fields" in error
				? (error as { form?: unknown }).form
				: error;
		const messages = formMessagesFrom(formError, form);

		if (messages.length) {
			return Array.from(new Set(messages)).map((message) => ({
				message,
				type: "negative"
			}));
		}
	}

	return [];
};

function FormFeedbackList({ form }: { form: AnyFormApi }) {
	const errorMap = useSelector(form.store, (state) => state.errorMap);

	return <FeedbackList feedback={formFeedback(form, errorMap)} />;
}

/**
 * Converts server feedback into the map shape TanStack stores under the
 * `onSubmit` error key. Paths that do not belong to a mounted field are
 * promoted to form-level errors instead of being silently dropped.
 */
const toServerValidationError = (form: AnyFormApi, feedback: FormFeedback) => {
	const errors: Array<Feedback> = [];
	const fields: Record<string, Array<Feedback>> = {};

	for (const [path, entries] of Object.entries(feedback)) {
		if (!entries?.length) continue;

		if (path === "_") {
			errors.push(...entries);
			continue;
		}

		if (form.getFieldMeta(path)) {
			fields[path] = entries;
			continue;
		}

		errors.push(...entries);
	}

	if (!errors.length && !Object.keys(fields).length) {
		return undefined;
	}

	return {
		fields,
		form: errors.length ? errors : undefined
	};
};

export default forwardRef(function ActionForm(
	{
		action: serverAction,
		children,
		className,
		debug = false,
		form,
		submitLabel,
		submitVariant
	}: {
		action: ServerAction;
		children?:
			| ReactElement<ComponentProps<typeof Field>>
			| Array<ReactElement<ComponentProps<typeof Field>>>;
		className?: string;
		debug?: boolean;
		form?: AnyFormApi;
		submitLabel: ComponentProps<typeof SubmitButton>["label"];
		submitVariant?: ComponentProps<typeof SubmitButton>["variant"];
	},
	ref: Ref<HTMLFormElement>
) {
	const [serverFeedback, setServerFeedback] = useState<FormFeedback>({});

	const feedback = serverFeedback._ ?? [];

	const clientServerAction = async (data: FormData) => {
		if (!form) {
			setServerFeedback({});

			const reply = await serverAction(data);

			if (reply) {
				setServerFeedback(extractFeedbackFrom(reply));
			}

			return;
		}

		// Clear feedback from the previous submission before validating again.
		// Without this, a server error stored under `onSubmit` would make the
		// form invalid and block the next submission until every field was
		// edited.
		form.setErrorMap({
			onSubmit: { fields: {}, form: undefined }
		});

		await form.handleSubmit();

		if (!form.state.isFieldsValid || !form.state.isValid) {
			return;
		}

		const reply = await serverAction(data);

		if (!reply) {
			form.reset();

			return;
		}

		const validationError = toServerValidationError(
			form,
			extractFeedbackFrom(reply)
		);

		if (validationError) {
			// Store server errors in TanStack's `onSubmit` error map. Unlike
			// `onServer`, submission errors are cleared when the user edits a
			// field, so stale server messages cannot be shown next to fresh
			// client errors.
			form.setErrorMap({ onSubmit: validationError });
		}
	};

	return (
		<NextForm
			{...{ ref }}
			action={clientServerAction}
			className={classNames(styles.form, className)}
		>
			{form ? (
				<FormFeedbackList {...{ form }} />
			) : (
				<FeedbackList {...{ feedback }} />
			)}

			{children}

			<SubmitButton label={submitLabel} variant={submitVariant} />

			{debug ? (
				<Debug
					value={{
						formId: form?.formId ?? "<undefined>",
						defaultValues:
							form?.options.defaultValues ?? "<undefined>",
						feedback
					}}
				/>
			) : null}
		</NextForm>
	);
});
