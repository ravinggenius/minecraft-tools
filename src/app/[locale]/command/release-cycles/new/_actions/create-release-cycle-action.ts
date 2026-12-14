import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import * as releaseCycleModel from "@/domains/release-cycle/model";
import { RELEASE_CYCLE_ATTRS } from "@/domains/release-cycle/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";
import { formStateFromError, validateFormData } from "@/library/form-state";
import type { ServerAction } from "@/library/server-action";

const createReleaseCycleAction: ServerAction = async (_previousState, data) => {
	"use server";

	await enforceAuthorization(["create", "new", "release-cycle"]);

	const locale = await extractLocaleFromRequest();

	const result = await validateFormData(RELEASE_CYCLE_ATTRS, data);

	if (!result.success) {
		return result.state;
	}

	try {
		await releaseCycleModel.create(result.data);

		revalidatePath(`/${locale}/command/release-cycles`);
	} catch (error: unknown) {
		return formStateFromError(error, result.values);
	}

	redirect(`/${locale}/command/release-cycles`);
};

export default createReleaseCycleAction;
