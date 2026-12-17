import { z } from "zod/v4";

export const THROTTLE = z.object({
	id: z.uuid(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
	key: z.string(),
	attempts: z.int(),
	windowStartedAt: z.iso.datetime(),
	lockedUntil: z.iso.datetime().nullish()
});

export type Throttle = z.infer<typeof THROTTLE>;

export const THROTTLE_LOCK = THROTTLE.pick({
	key: true,
	lockedUntil: true
});

export const THROTTLE_FAILURE = THROTTLE.pick({
	attempts: true,
	lockedUntil: true
});
