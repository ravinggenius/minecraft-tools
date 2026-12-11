import { z } from "zod/v4";

import { PLATFORM } from "../platform/schema";
import { RELEASE_CYCLE } from "../release-cycle/schema";

export const EDITION = z.enum(["bedrock", "java"]);

export type Edition = z.infer<typeof EDITION>;

export const RELEASE = z.object({
	id: z.uuid(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
	edition: EDITION,
	version: z.string().regex(/\d+(?:\.\d+){1,3}/),
	cycleId: RELEASE_CYCLE.shape.id.optional(),
	developmentReleasedOn: z.iso.date().nullish(),
	// Admin- and import-supplied changelog links must not be able to execute
	// script when they are rendered.
	changelog: z.url({ protocol: /^https?$/ }).nullish(),
	isAvailableForTools: z.coerce.boolean(),
	isLatest: z.boolean().readonly()
});

export type Release = z.infer<typeof RELEASE>;

export const PLATFORM_RELEASE = z.object({
	id: z.uuid(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
	platformId: PLATFORM.shape.id,
	releaseId: RELEASE.shape.id,
	productionReleasedOn: z.iso.date()
});

export type PlatformRelease = z.infer<typeof PLATFORM_RELEASE>;

export const FLATTENED_RELEASE = RELEASE.pick({
	edition: true,
	version: true,
	developmentReleasedOn: true,
	changelog: true,
	isLatest: true,
	isAvailableForTools: true
})
	.extend({
		id: z
			.union([PLATFORM_RELEASE.shape.id, RELEASE.shape.id])
			.describe("Either the platform release ID or the release ID"),
		releaseId: RELEASE.shape.id,
		cycle: RELEASE_CYCLE.pick({
			id: true,
			name: true
		}).nullish(),
		firstProductionReleasedOn:
			PLATFORM_RELEASE.shape.productionReleasedOn.nullish()
	})
	.and(
		z.union([
			z.object({
				platformReleaseId: PLATFORM_RELEASE.shape.id,
				platform: PLATFORM.pick({
					id: true,
					name: true
				}).extend({
					productionReleasedOn:
						PLATFORM_RELEASE.shape.productionReleasedOn
				})
			}),
			z.object({
				platformReleaseId: z.never().nullish(),
				platform: z.never().nullish()
			})
		])
	);

export type FlattenedRelease = z.infer<typeof FLATTENED_RELEASE>;

export const NORMALIZED_RELEASE = RELEASE.omit({
	createdAt: true,
	updatedAt: true,
	cycleId: true
})
	.extend({
		cycle: RELEASE_CYCLE.pick({
			id: true,
			name: true
		}).nullish()
	})
	.and(
		z.union([
			z.object({
				firstProductionReleasedOn:
					PLATFORM_RELEASE.shape.productionReleasedOn.nullish(),
				platforms: z.array(
					PLATFORM.pick({
						id: true,
						name: true
					}).extend({
						productionReleasedOn:
							PLATFORM_RELEASE.shape.productionReleasedOn
					})
				)
			}),
			z.object({
				firstProductionReleasedOn: z.never().nullish(),
				platforms: z.array(z.never())
			})
		])
	);

export type NormalizedRelease = z.infer<typeof NORMALIZED_RELEASE>;

export const RELEASE_ATTRS = RELEASE.omit({
	id: true,
	createdAt: true,
	updatedAt: true,
	cycleId: true,
	isLatest: true
}).extend({
	cycle: z.object({
		id: RELEASE_CYCLE.shape.id.optional()
	}),
	platforms: z
		.array(
			PLATFORM.omit({
				createdAt: true,
				updatedAt: true,
				name: true
			}).extend({
				productionReleasedOn:
					PLATFORM_RELEASE.shape.productionReleasedOn
			})
		)
		.default([])
});

export type ReleaseAttrs = z.infer<typeof RELEASE_ATTRS>;

export const UPCOMING = z.literal("upcoming");

export const IMPORT_RELEASE = RELEASE.pick({
	edition: true,
	version: true,
	developmentReleasedOn: true,
	changelog: true
}).extend({
	cycleName: RELEASE_CYCLE.shape.name,
	// Fixture imports are available to the tools unless explicitly disabled.
	isAvailableForTools: RELEASE.shape.isAvailableForTools.default(true),
	platformsCondensed: z.record(
		z.union([UPCOMING, PLATFORM_RELEASE.shape.productionReleasedOn]),
		z.array(PLATFORM.shape.name)
	)
});

export type ImportRelease = z.infer<typeof IMPORT_RELEASE>;

export const IMPORT_RELEASES = z.array(IMPORT_RELEASE);

export type ImportReleases = z.infer<typeof IMPORT_RELEASES>;
