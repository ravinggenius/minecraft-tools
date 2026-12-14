"use client";

import {
	AnyFormApi,
	isGlobalFormValidationError,
	mergeAndUpdate,
	useIsomorphicLayoutEffect,
	useSelector
} from "@tanstack/react-form";
import {
	initialFormState,
	mergeForm,
	useTransform
} from "@tanstack/react-form-nextjs";
import classNames from "classnames";
import NextForm from "next/form";
import {
	ComponentProps,
	forwardRef,
	ReactElement,
	Ref,
	useActionState,
	useRef
} from "react";

import Debug from "@/components/Debug/Debug";
import FeedbackList from "@/components/FeedbackList/FeedbackList";
import Field from "@/components/Field/Field";
import SubmitButton from "@/components/SubmitButton/SubmitButton";
import { feedbackFromErrorMap, messagesFrom } from "@/library/form-feedback";
import type { ServerAction, ServerFormState } from "@/library/server-action";

import styles from "./Form.module.scss";

/**
 * TanStack creates metadata for paths that have no rendered field (for
 * example the empty path used by form-level schema errors). Only fields with
 * a mounted instance render their own feedback, so everything else belongs to
 * the form.
 */
const hasMountedField = (form: AnyFormApi | undefined, path: string) =>
	Boolean(form?.getFieldInfo(path as never)?.instance);

/**
 * Standard-schema form validators return a record of field paths to issues.
 * Errors for mounted fields are rendered by those fields already, so only
 * paths without a matching field (including the empty, form-level path) are
 * returned here.
 */
const formMessagesFrom = (error: unknown, form?: AnyFormApi): Array<string> => {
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
		hasMountedField(form, path) ? [] : formMessagesFrom(issues, form)
	);
};

const validationMessages = (
	error: unknown,
	form?: AnyFormApi
): Array<string> => {
	if (!isGlobalFormValidationError(error)) {
		return formMessagesFrom(error, form);
	}

	const fields = error.fields ?? {};

	return [
		...formMessagesFrom(error.form, form),
		...Object.entries(fields).flatMap(([path, issue]) =>
			hasMountedField(form, path) ? [] : formMessagesFrom(issue, form)
		)
	];
};

/**
 * TanStack stores only the form-level part of a global validation error and
 * copies field errors onto mounted fields. Errors returned for fields that are
 * not rendered would be dropped, so fold those into the form-level messages
 * before the state is merged.
 */
const serverStateForForm = (
	state: ServerFormState,
	form: AnyFormApi
): ServerFormState => {
	const onServer = state.errorMap.onServer;

	if (!onServer) return state;

	const formMessages = formMessagesFrom(onServer.form);
	const fields: Record<string, Array<string>> = {};

	for (const [path, issue] of Object.entries(onServer.fields ?? {})) {
		const messages = messagesFrom(issue);

		if (hasMountedField(form, path)) {
			fields[path] = [...(fields[path] ?? []), ...messages];
		} else {
			formMessages.push(...messages);
		}
	}

	return {
		...state,
		errorMap: {
			onServer: {
				form:
					formMessages.length === 0
						? undefined
						: formMessages.length === 1
							? formMessages[0]
							: formMessages,
				fields
			}
		}
	};
};

/**
 * TanStack clears the form-level server error when a field validates again,
 * but leaves the copies it wrote onto each field's metadata. Clear both so a
 * stale server message cannot outlive the server state that produced it.
 */
const clearServerErrors = (form: AnyFormApi) => {
	if (form.state.errorMap.onServer !== undefined) {
		form.setErrorMap({ onServer: undefined });
	}

	for (const path of Object.keys(form.fieldInfo)) {
		const field = form.fieldInfo[path]?.instance;

		if (field?.getMeta().errorMap?.onServer === undefined) continue;

		form.setFieldMeta(path as never, (prev) => ({
			...prev,
			errorMap: {
				...prev.errorMap,
				onServer: undefined
			},
			errorSourceMap: {
				...prev.errorSourceMap,
				onServer: undefined
			}
		}));
	}
};

function FormFeedbackList({ form }: { form: AnyFormApi }) {
	const errorMap = useSelector(form.store, (state) => state.errorMap);

	return (
		<FeedbackList
			feedback={feedbackFromErrorMap(errorMap, (error) =>
				validationMessages(error, form)
			)}
		/>
	);
}

function FormStateSync({
	form,
	state
}: {
	form: AnyFormApi;
	state: ServerFormState | undefined;
}) {
	const transform = useTransform(
		(baseForm) =>
			mergeForm(
				baseForm,
				(state ? serverStateForForm(state, form) : state) as never
			),
		[state, form]
	);
	const values = useSelector(form.store, (formState) => formState.values);
	const previousState = useRef<ServerFormState | undefined>(initialFormState);
	const mergedValues = useRef<unknown>(undefined);

	useIsomorphicLayoutEffect(() => {
		if (state !== previousState.current) {
			previousState.current = state;

			// A returned state contains server validation errors. Merge it so
			// TanStack can attach the errors to the matching fields.
			if (state && state !== initialFormState) {
				mergeAndUpdate(form, transform as never);
				mergedValues.current = form.state.values;

				return;
			}

			// A successful action returns no state. Any errors from an earlier
			// submission are now stale.
			if (state === undefined) {
				mergedValues.current = undefined;
				clearServerErrors(form);
			}

			return;
		}

		// The action state did not change, so a different value means the user
		// edited the form after the server had reported an error.
		if (values === mergedValues.current) return;

		clearServerErrors(form);
	}, [form, state, transform, values]);

	return null;
}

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
	const [state, dispatch] = useActionState<
		ServerFormState | undefined,
		FormData
	>(serverAction, initialFormState);

	return (
		<NextForm
			{...{ ref }}
			action={dispatch}
			className={classNames(styles.form, className)}
			// The native action always runs so the server stays authoritative
			// and the form still works without JavaScript. `handleSubmit` runs
			// the client validators in parallel; the server validates the
			// submitted data again, so an invalid client value does not stop
			// the request from producing authoritative feedback.
			onSubmit={
				form
					? () => {
							void form.handleSubmit();
						}
					: undefined
			}
		>
			{form ? <FormStateSync {...{ form, state }} /> : null}

			{form ? (
				<FormFeedbackList {...{ form }} />
			) : (
				<FeedbackList
					feedback={feedbackFromErrorMap(
						state?.errorMap,
						validationMessages
					)}
				/>
			)}

			{children}

			<SubmitButton label={submitLabel} variant={submitVariant} />

			{debug ? (
				<Debug
					value={{
						formId: form?.formId ?? "<undefined>",
						defaultValues:
							form?.options.defaultValues ?? "<undefined>",
						errorMap: state?.errorMap ?? form?.state.errorMap
					}}
				/>
			) : null}
		</NextForm>
	);
});
