import { timingSafeEqual } from "node:crypto";

import * as config from "@/services/config-service/service";

const AUTHORIZATION_SCHEME = "Bearer ";

const unauthorized = () =>
	new Response("Unauthorized", {
		status: 401
	});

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

	const token = Buffer.from(
		authorization.slice(AUTHORIZATION_SCHEME.length),
		"utf8"
	);
	const expected = Buffer.from(config.cronSecret, "utf8");

	if (token.length !== expected.length || !timingSafeEqual(token, expected)) {
		return unauthorized();
	}

	return null;
};
