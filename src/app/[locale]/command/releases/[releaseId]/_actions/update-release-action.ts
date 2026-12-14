import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod/v4";

import * as releaseModel from "@/domains/release/model";
import { Release, RELEASE_ATTRS } from "@/domains/release/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";
import CodedError from "@/library/coded-error";
import { normalizeFormData } from "@/library/server-action";
import type { ServerAction } from "@/library/server-action";

const updateRelease =
	(releaseId: Release["id"]): ServerAction =>
	async (data) => {
		"use server";

		await enforceAuthorization(["update", "any", "release"]);

		const locale = await extractLocaleFromRequest();

		const result = await normalizeFormData(RELEASE_ATTRS, data);

		if (!result.success) {
			return { issues: result.error.issues };
		}

		try {
			await releaseModel.update(releaseId, result.data);

			revalidatePath(`/${locale}/compendium/releases`);
			revalidatePath(`/${locale}/command/releases`);
			revalidatePath(`/${locale}/command/releases/${releaseId}`);
		} catch (error: unknown) {
			if (error instanceof CodedError) {
				return error.toJson();
			} else if (error instanceof ZodError) {
				return { issues: error.issues };
			} else {
				throw error;
			}
		}

		redirect(`/${locale}/command/releases`);
	};

export default updateRelease;
