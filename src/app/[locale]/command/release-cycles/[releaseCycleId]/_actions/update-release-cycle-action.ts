import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import * as releaseCycleModel from "@/domains/release-cycle/model";
import {
	RELEASE_CYCLE_ATTRS,
	ReleaseCycle
} from "@/domains/release-cycle/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";
import { formStateFromError } from "@/library/form-state";
import { normalizeFormData } from "@/library/server-action";
import type { ServerAction } from "@/library/server-action";

const updateReleaseCycleAction =
	(releaseCycleId: ReleaseCycle["id"]): ServerAction =>
	async (data) => {
		"use server";

		await enforceAuthorization(["update", "any", "release-cycle"]);

		const locale = await extractLocaleFromRequest();

		const result = await normalizeFormData(RELEASE_CYCLE_ATTRS, data);

		if (!result.success) {
			return { issues: result.error.issues };
		}

		try {
			const updatedReleaseCycle = await releaseCycleModel.update(
				releaseCycleId,
				result.data
			);

			revalidatePath(`/${locale}/command/release-cycles`);
			revalidatePath(
				`/${locale}/command/release-cycles/${updatedReleaseCycle.id}`
			);
		} catch (error: unknown) {
			return formStateFromError(error);
		}

		redirect(`/${locale}/command/release-cycles`);
	};

export default updateReleaseCycleAction;
