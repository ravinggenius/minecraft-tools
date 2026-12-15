import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import * as releaseModel from "@/domains/release/model";
import { RELEASE_ATTRS } from "@/domains/release/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";
import { formStateFromError, validateFormData } from "@/library/form-state";
import type { ServerAction } from "@/library/server-action";

const createRelease: ServerAction = async (_previousState, data) => {
	"use server";

	await enforceAuthorization(["create", "new", "release"]);

	const locale = await extractLocaleFromRequest();

	const result = await validateFormData(RELEASE_ATTRS, data);

	if (!result.success) {
		return result.state;
	}

	try {
		await releaseModel.create(result.data);

		revalidatePath(`/${locale}/compendium/releases`);
		revalidatePath(`/${locale}/command/releases`);
	} catch (error: unknown) {
		return formStateFromError(error, result.values);
	}

	redirect(`/${locale}/command/releases`);
};

export default createRelease;
