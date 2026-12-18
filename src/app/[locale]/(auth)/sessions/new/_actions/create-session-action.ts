import { redirect } from "next/navigation";

import * as sessionModel from "@/domains/session/model";
import { SESSION_CREDENTIALS } from "@/domains/session/schema";
import { extractLocaleFromRequest } from "@/i18n/server";
import { formStateFromError, validateFormData } from "@/library/form-state";
import { getClientIp } from "@/library/request-ip";
import type { ServerAction } from "@/library/server-action";
import {
	maybeProfileFromSession,
	writeSessionCookie
} from "@/library/session-manager";

const createSessionAction: ServerAction = async (_previousState, data) => {
	"use server";

	const maybeProfile = await maybeProfileFromSession();

	const locale = await extractLocaleFromRequest();

	if (maybeProfile) {
		redirect(`/${locale}/profile`);
	}

	const result = await validateFormData(SESSION_CREDENTIALS, data);

	if (!result.success) {
		return result.state;
	}

	try {
		const session = await sessionModel.create(result.data, {
			ip: await getClientIp()
		});

		await writeSessionCookie(session);
	} catch (error: unknown) {
		return formStateFromError(error, result.values);
	}

	redirect(`/${locale}/profile`);
};

export default createSessionAction;
