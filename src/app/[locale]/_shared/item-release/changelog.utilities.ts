import { FlattenedItemRelease } from "@/domains/item-release/schema";

import { Translate } from "./translate";

export type DetailRange = Pick<
	FlattenedItemRelease,
	"color" | "rarity" | "stackSize" | "translationKey"
> & {
	fromVersion: FlattenedItemRelease["version"];
	toVersion: FlattenedItemRelease["version"];
};

export type DetailChangeField =
	"color" | "rarity" | "stackSize" | "translationKey";

export type DetailChangelogEntry = DetailRange & {
	changes: Array<DetailChangeField>;
	isInitial: boolean;
};

const DETAIL_FIELDS: Array<DetailChangeField> = [
	"color",
	"rarity",
	"stackSize",
	"translationKey"
];

const normalizeDetailValue = <T>(value: T | null | undefined) => value ?? null;

export const sameDetails = (
	range: Pick<
		FlattenedItemRelease,
		"color" | "rarity" | "stackSize" | "translationKey"
	>,
	release: Pick<
		FlattenedItemRelease,
		"color" | "rarity" | "stackSize" | "translationKey"
	>
) =>
	DETAIL_FIELDS.every(
		(field) =>
			normalizeDetailValue(range[field]) ===
			normalizeDetailValue(release[field])
	);

export const groupDetailRanges = (
	releases: ReadonlyArray<FlattenedItemRelease>
) => {
	const ranges: Array<DetailRange> = [];

	for (const release of releases) {
		const last = ranges[ranges.length - 1];

		if (last && sameDetails(last, release)) {
			last.toVersion = release.version;
		} else {
			ranges.push({
				fromVersion: release.version,
				toVersion: release.version,
				color: release.color ?? null,
				rarity: release.rarity,
				stackSize: release.stackSize,
				translationKey: release.translationKey ?? null
			});
		}
	}

	return ranges;
};

export const buildDetailChangelog = (
	releases: ReadonlyArray<FlattenedItemRelease>
) => {
	const ranges = groupDetailRanges(releases);

	return ranges
		.map((range, index) => {
			const previous = ranges[index - 1];

			return {
				...range,
				isInitial: !previous,
				changes: previous
					? DETAIL_FIELDS.filter(
							(field) =>
								normalizeDetailValue(range[field]) !==
								normalizeDetailValue(previous[field])
						)
					: [...DETAIL_FIELDS]
			};
		})
		.reverse();
};

export const buildEditionChangelog = (
	releases: ReadonlyArray<FlattenedItemRelease>
) => {
	const releasesByEdition = new Map<
		FlattenedItemRelease["edition"],
		Array<FlattenedItemRelease>
	>();

	for (const release of releases) {
		const editionReleases = releasesByEdition.get(release.edition);

		if (editionReleases) {
			editionReleases.push(release);
		} else {
			releasesByEdition.set(release.edition, [release]);
		}
	}

	return Array.from(releasesByEdition, ([edition, editionReleases]) => ({
		edition,
		changelog: buildDetailChangelog(editionReleases)
	})).sort((a, b) => a.edition.localeCompare(b.edition));
};

export const detailChangeValue = (
	entry: DetailChangelogEntry,
	field: DetailChangeField,
	tResults: Translate
): string | null => {
	switch (field) {
		case "color":
			return entry.color
				? tResults("colors.value", { color: entry.color })
				: null;
		case "rarity":
			return tResults("rarities.value", { rarity: entry.rarity });
		case "stackSize":
			return tResults("stack-sizes.value", {
				stackSize: entry.stackSize
			});
		case "translationKey":
			return entry.translationKey
				? tResults("translation-keys.value", {
						translationKey: entry.translationKey
					})
				: null;
		default: {
			const _exhaustive: never = field;
			throw new Error(
				`Unhandled detail change field: ${_exhaustive as string}`
			);
		}
	}
};

export const buildDetailChangesText = (
	entry: DetailChangelogEntry,
	t: Translate,
	tResults: Translate
) => {
	const changes = entry.changes
		.map((field) => {
			const value = detailChangeValue(entry, field, tResults);

			return value ? t(`changelog.change-${field}`, { value }) : null;
		})
		.filter((value): value is string => Boolean(value));

	const changeText = changes.join(", ");

	if (!entry.isInitial) {
		return changeText;
	}

	const added = t("changelog.change-added");

	return changeText ? `${added}: ${changeText}` : added;
};
