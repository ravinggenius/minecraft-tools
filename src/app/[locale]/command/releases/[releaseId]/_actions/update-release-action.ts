import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import * as releaseModel from "@/domains/release/model";
import { Release, RELEASE_ATTRS } from "@/domains/release/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";
import { formStateFromError, validateFormData } from "@/library/form-state";
import type { ServerAction } from "@/library/server-action";

const updateRelease =
	(releaseId: Release["id"]): ServerAction =>
	async (_previousState, data) => {
		"use server";

		await enforceAuthorization(["update", "any", "release"]);

		const locale = await extractLocaleFromRequest();

		const result = await validateFormData(RELEASE_ATTRS, data);

		if (!result.success) {
			return result.state;
		}

		try {
			await releaseModel.update(releaseId, result.data);

			revalidatePath(`/${locale}/compendium/releases`);
			revalidatePath(`/${locale}/command/releases`);
			revalidatePath(`/${locale}/command/releases/${releaseId}`);
		} catch (error: unknown) {
			return formStateFromError(error, result.values);
		}

		redirect(`/${locale}/command/releases`);
	};

export default updateRelease;
