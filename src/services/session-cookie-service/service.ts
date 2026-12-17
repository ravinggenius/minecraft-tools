import { cookies } from "next/headers";
import { cache } from "react";

import * as config from "../config-service/service";
import * as secretService from "../secret-service/service";

if (process.env.NEXT_RUNTIME === "nodejs") {
	await import("server-only");
}

export const write = async (payload: string, expiresAt: Date) =>
	(await cookies()).set(
		config.sessionName,
		await secretService.encrypt(payload),
		{
			...config.sessionCookieOptions,
			expires: expiresAt
		}
	);

export const read = cache(async () => {
	const token = (await cookies()).get(config.sessionName)?.value;

	if (!token) {
		return undefined;
	}

	try {
		return await (secretService.decrypt(token) as Promise<string>);
	} catch {
		try {
			await clear();
		} catch {
			// Server Components cannot modify cookies. Treating the cookie as
			// absent is still enough to log the request out; the browser will
			// replace it once the response clears or overwrites the cookie.
		}

		return undefined;
	}
});

export const clear = async () => (await cookies()).delete(config.sessionName);
