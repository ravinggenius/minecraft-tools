import { SEARCH_QUERY } from "@/components/SearchForm/SearchForm.schema";
import { Include } from "@/domains/item-translation-key/search.schema";

export const QUERY = SEARCH_QUERY(
	["identifier"] as const,
	[] as const,
	(rawQuery) =>
		({
			text: rawQuery.text,
			identifier: rawQuery.identifier
		}) satisfies Include
);
