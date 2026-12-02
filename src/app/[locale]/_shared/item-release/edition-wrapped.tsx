import { EditionWrapped } from "@/domains/item-release/schema";

import { Translate } from "./translate";

// i18next can't type the interpolation keys/values these helpers build at
// runtime, so the dynamic calls use a structural signature.
type DynamicTranslate = (
	key: string,
	options?: Record<string, unknown>
) => string;

export const editionEntries = <T,>(
	value: EditionWrapped<T> | null | undefined
) => {
	if (!value) {
		return [];
	}

	const entries: Array<{ edition: "bedrock" | "java" | "both"; value: T }> =
		[];

	if (value.both !== undefined) {
		entries.push({ edition: "both", value: value.both });
	}

	if (value.bedrock !== undefined) {
		entries.push({ edition: "bedrock", value: value.bedrock });
	}

	if (value.java !== undefined) {
		entries.push({ edition: "java", value: value.java });
	}

	return entries;
};

export const editionWrappedText = <T,>(
	t: Translate,
	value: EditionWrapped<T> | null | undefined,
	key: string,
	paramName: string
) => {
	const entries = editionEntries(value);
	const translate = t as unknown as DynamicTranslate;

	if (entries.length === 0) {
		return [];
	}

	if (entries.length === 1 && entries[0].edition === "both") {
		return translate(`${key}.value`, { [paramName]: entries[0].value });
	}

	return entries
		.filter((entry) => entry.edition !== "both")
		.map((entry) =>
			translate(`${key}.value_editioned`, {
				context: "editioned",
				edition: entry.edition,
				[paramName]: entry.value
			})
		);
};

export const editionWrappedNodes = <T,>(
	t: Translate,
	value: EditionWrapped<T> | null | undefined,
	key: string,
	paramName: string
) => {
	const entries = editionEntries(value);
	const translate = t as unknown as DynamicTranslate;

	if (entries.length === 0) {
		return null;
	}

	if (entries.length === 1 && entries[0].edition === "both") {
		return translate(`${key}.value`, { [paramName]: entries[0].value });
	}

	const parts = entries.filter((entry) => entry.edition !== "both");

	return (
		<ul>
			{parts.map((entry) => (
				<li key={entry.edition}>
					{translate(`${key}.value_editioned`, {
						context: "editioned",
						edition: entry.edition,
						[paramName]: entry.value
					})}
				</li>
			))}
		</ul>
	);
};
