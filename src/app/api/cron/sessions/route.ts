import { NextRequest } from "next/server";

import * as sessionModel from "@/domains/session/model";
import { ensureCronAuthorized } from "@/library/cron-authorization";

const clearExpiredSessions = async (request: NextRequest) => {
	const rejection = ensureCronAuthorized(request);

	if (rejection) {
		return rejection;
	}

	await sessionModel.clearExpired();

	return new Response(undefined, {
		status: 204
	});
};

// Vercel Cron always issues `GET` requests, so `GET` has to remain; the shared
// secret is what protects it. `POST` is also accepted for manual invocation.
export const GET = clearExpiredSessions;
export const POST = clearExpiredSessions;
