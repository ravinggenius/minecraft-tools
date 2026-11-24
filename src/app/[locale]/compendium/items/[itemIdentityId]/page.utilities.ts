import { FlattenedItemRelease } from "@/domains/item-release/schema";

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
): Array<DetailRange> => {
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
): Array<DetailChangelogEntry> => {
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
