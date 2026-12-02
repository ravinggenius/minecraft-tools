import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import * as itemReleaseModel from "@/domains/item-release/model";
import { NormalizedItemRelease } from "@/domains/item-release/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { enforceAuthorization } from "@/library/authorization";

const deleteItemReleaseAction =
	(itemIdentityId: NormalizedItemRelease["itemIdentityId"]) => async () => {
		"use server";

		await enforceAuthorization(["destroy", "any", "item-release"]);

		const locale = await extractLocaleFromRequest();

		await itemReleaseModel.destroyByItemIdentityId(itemIdentityId);

		revalidatePath(`/${locale}/command/item-releases`);
		revalidatePath(`/${locale}/compendium/items`);

		redirect(`/${locale}/command/item-releases`);
	};

export default deleteItemReleaseAction;
