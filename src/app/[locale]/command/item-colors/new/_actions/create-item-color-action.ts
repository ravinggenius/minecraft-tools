import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import * as itemColorModel from "@/domains/item-color/model";
import { ITEM_COLOR_ATTRS } from "@/domains/item-color/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";
import { formStateFromError } from "@/library/form-state";
import { normalizeFormData } from "@/library/server-action";
import type { ServerAction } from "@/library/server-action";

const createItemColorAction: ServerAction = async (data) => {
	"use server";

	await enforceAuthorization(["create", "new", "item-color"]);

	const locale = await extractLocaleFromRequest();

	const result = await normalizeFormData(ITEM_COLOR_ATTRS, data);

	if (!result.success) {
		return { issues: result.error.issues };
	}

	try {
		await itemColorModel.create(result.data);

		revalidatePath(`/${locale}/command/item-colors`);
	} catch (error: unknown) {
		return formStateFromError(error);
	}

	redirect(`/${locale}/command/item-colors`);
};

export default createItemColorAction;
