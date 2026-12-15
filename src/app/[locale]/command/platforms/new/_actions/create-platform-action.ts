import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import * as platformModel from "@/domains/platform/model";
import { PLATFORM_ATTRS } from "@/domains/platform/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";
import { formStateFromError, validateFormData } from "@/library/form-state";
import type { ServerAction } from "@/library/server-action";

const createPlatformAction: ServerAction = async (_previousState, data) => {
	"use server";

	await enforceAuthorization(["create", "new", "platform"]);

	const locale = await extractLocaleFromRequest();

	const result = await validateFormData(PLATFORM_ATTRS, data);

	if (!result.success) {
		return result.state;
	}

	try {
		await platformModel.create(result.data);

		revalidatePath(`/${locale}/command/platforms`);
	} catch (error: unknown) {
		return formStateFromError(error, result.values);
	}

	redirect(`/${locale}/command/platforms`);
};

export default createPlatformAction;
