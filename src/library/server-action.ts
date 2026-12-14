import type { AnyFormApi } from "@tanstack/react-form";

/**
 * The subset of TanStack Form state that a server action can return to the
 * client. The client merges it back into the form with `mergeForm`, so server
 * validation participates in the normal error lifecycle.
 */
export type ServerFormState = Pick<
	AnyFormApi["state"],
	"values" | "errors" | "errorMap"
>;

/**
 * A Next.js server action used as a form action. It receives the previous
 * action state so it can be passed to React's `useActionState`.
 */
export type ServerAction = (
	previousState: ServerFormState | undefined,
	formData: FormData
) => Promise<ServerFormState | undefined>;
