import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import * as itemRarityModel from "@/domains/item-rarity/model";
import { ITEM_RARITY_ATTRS } from "@/domains/item-rarity/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";
import { formStateFromError, validateFormData } from "@/library/form-state";
import type { ServerAction } from "@/library/server-action";

const createItemRarityAction: ServerAction = async (_previousState, data) => {
	"use server";

	await enforceAuthorization(["create", "new", "item-rarity"]);

	const locale = await extractLocaleFromRequest();

	const result = await validateFormData(ITEM_RARITY_ATTRS, data);

	if (!result.success) {
		return result.state;
	}

	try {
		await itemRarityModel.create(result.data);

		revalidatePath(`/${locale}/command/item-rarities`);
	} catch (error: unknown) {
		return formStateFromError(error, result.values);
	}

	redirect(`/${locale}/command/item-rarities`);
};

export default createItemRarityAction;
