import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import * as releaseModel from "@/domains/release/model";
import { RELEASE_ATTRS } from "@/domains/release/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";
import { formStateFromError } from "@/library/form-state";
import { normalizeFormData } from "@/library/server-action";
import type { ServerAction } from "@/library/server-action";

const createRelease: ServerAction = async (data) => {
	"use server";

	await enforceAuthorization(["create", "new", "release"]);

	const locale = await extractLocaleFromRequest();

	const result = await normalizeFormData(RELEASE_ATTRS, data);

	if (!result.success) {
		return { issues: result.error.issues };
	}

	try {
		await releaseModel.create(result.data);

		revalidatePath(`/${locale}/compendium/releases`);
		revalidatePath(`/${locale}/command/releases`);
	} catch (error: unknown) {
		return formStateFromError(error);
	}

	redirect(`/${locale}/command/releases`);
};

export default createRelease;
