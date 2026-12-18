import { setTimeout as wait } from "node:timers/promises";
import type { CommonQueryMethods } from "slonik";

import * as config from "@/services/config-service/service";
import { VOID } from "@/services/datastore-service/schema";
import { pool, sql } from "@/services/datastore-service/service";

import { type Throttle, THROTTLE_FAILURE } from "./schema";

if (process.env.NEXT_RUNTIME === "nodejs") {
	await import("server-only");
}

export const keysFor = (scope: string, email: string, ip?: string) => {
	const normalizedIp = ip?.trim().toLowerCase();

	return [
		`${scope}:account:${email.trim().toLowerCase()}`,
		normalizedIp ? `${scope}:ip:${normalizedIp}` : undefined
	].filter(Boolean);
};

const throttleWindow = sql.fragment`NOW() - (${config.throttle.windowSeconds} * INTERVAL '1 second')`;

export const isLocked = async (keys: ReadonlyArray<Throttle["key"]>) =>
	(await pool).exists(sql.type(VOID)`
		SELECT
			1
		FROM
			throttles
		WHERE
			key = ANY(${sql.array([...keys], "text")})
			AND locked_until > NOW()
	`);

export const recordFailure = async (keys: ReadonlyArray<Throttle["key"]>) => {
	const locked = await (
		await pool
	).transaction((transaction) =>
		keys.reduce(async (locked, key) => {
			const previous = await locked;

			const result = await transaction.one(sql.type(THROTTLE_FAILURE)`
					INSERT INTO
						throttles AS t (
							key,
							attempts,
							window_started_at,
							locked_until
						)
					VALUES
						(${key}, 1, NOW(), NULL)
					ON CONFLICT (key) DO UPDATE
					SET
						attempts = CASE
							WHEN COALESCE(t.locked_until <= NOW(), FALSE)
								OR t.window_started_at <= ${throttleWindow} THEN 1
							ELSE t.attempts + 1
						END,
						window_started_at = CASE
							WHEN COALESCE(t.locked_until <= NOW(), FALSE)
								OR t.window_started_at <= ${throttleWindow} THEN NOW()
							ELSE t.window_started_at
						END,
						locked_until = CASE
							WHEN (
								CASE
									WHEN COALESCE(t.locked_until <= NOW(), FALSE)
										OR t.window_started_at <= ${throttleWindow} THEN 1
									ELSE t.attempts + 1
								END
							) >= ${config.throttle.maxAttempts}
							THEN NOW() + (${config.throttle.lockoutSeconds} * INTERVAL '1 second')
							ELSE NULL
						END,
						updated_at = DEFAULT
					RETURNING
						attempts,
						locked_until
				`);

			return (
				previous ||
				Boolean(
					result.lockedUntil &&
					new Date(result.lockedUntil) > new Date()
				)
			);
		}, Promise.resolve(false))
	);

	await wait(config.throttle.failureDelayMs);

	return locked;
};

export const clear = async (
	keys: ReadonlyArray<Throttle["key"]>,
	connection?: Pick<CommonQueryMethods, "query">
) => {
	if (keys.length === 0) {
		return;
	}

	await (connection ?? (await pool)).query(sql.type(VOID)`
		DELETE FROM throttles
		WHERE
			key = ANY(${sql.array([...keys], "text")})
	`);
};
