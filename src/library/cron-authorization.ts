import { createHash, timingSafeEqual } from "node:crypto";

import * as config from "@/services/config-service/service";

const AUTHORIZATION_SCHEME = "Bearer ";

const unauthorized = () =>
	new Response("Unauthorized", {
		status: 401
	});

/**
 * Reduces a value to a fixed-length SHA-256 digest so secrets of different
 * lengths can be compared without leaking the expected length through an early
 * return or the timing of `timingSafeEqual`.
 */
const digest = (value: string) =>
	createHash("sha256").update(value, "utf8").digest();

/**
 * Ensures a cron request carries the shared secret configured in
 * `CRON_SECRET`, which Vercel Cron sends as `Authorization: Bearer $CRON_SECRET`.
 *
 * Returns a `401` response when the request must be rejected, or `null` when it
 * may proceed.
 */
export const ensureCronAuthorized = (request: Request) => {
	const authorization = request.headers.get("authorization");

	if (!authorization?.startsWith(AUTHORIZATION_SCHEME)) {
		return unauthorized();
	}

	const token = digest(authorization.slice(AUTHORIZATION_SCHEME.length));
	const expected = digest(config.cronSecret);

	if (!timingSafeEqual(token, expected)) {
		return unauthorized();
	}

	return null;
};
