import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import * as itemTranslationKeyModel from "@/domains/item-translation-key/model";
import { ITEM_TRANSLATION_KEY_ATTRS } from "@/domains/item-translation-key/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";
import { formStateFromError, validateFormData } from "@/library/form-state";
import type { ServerAction } from "@/library/server-action";

const createItemTranslationKeyAction: ServerAction = async (
	_previousState,
	data
) => {
	"use server";

	await enforceAuthorization(["create", "new", "item-translation-key"]);

	const locale = await extractLocaleFromRequest();

	const result = await validateFormData(ITEM_TRANSLATION_KEY_ATTRS, data);

	if (!result.success) {
		return result.state;
	}

	try {
		await itemTranslationKeyModel.create(result.data);

		revalidatePath(`/${locale}/command/item-translation-keys`);
	} catch (error: unknown) {
		return formStateFromError(error, result.values);
	}

	redirect(`/${locale}/command/item-translation-keys`);
};

export default createItemTranslationKeyAction;
