import { ZodError } from "zod/v4";

import CodedError from "./coded-error";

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
