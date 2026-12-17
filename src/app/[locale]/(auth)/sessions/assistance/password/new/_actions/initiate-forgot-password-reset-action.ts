import { redirect } from "next/navigation";

import * as accountModel from "@/domains/account/model";
import { ACCOUNT } from "@/domains/account/schema";
import * as passwordResetModel from "@/domains/password-reset/model";
import * as throttle from "@/domains/throttle/model";
import sendForgotPassword from "@/emails/forgot-password";
import { extractLocaleFromRequest } from "@/i18n/server";
import CodedError, { ERROR_CODE } from "@/library/coded-error";
import { formStateFromError, validateFormData } from "@/library/form-state";
import { getClientIp } from "@/library/request-ip";
import type { ServerAction } from "@/library/server-action";
import { maybeProfileFromSession } from "@/library/session-manager";
import * as config from "@/services/config-service/service";
import * as secretService from "@/services/secret-service/service";

const PASSWORD_RESET_REQUEST_SCOPE = "password-reset-request" as const;

const initiateForgotPasswordResetAction: ServerAction = async (
	_previousState,
	data
) => {
	"use server";

	const maybeProfile = await maybeProfileFromSession();

	const locale = await extractLocaleFromRequest();

	if (maybeProfile) {
		redirect(`/${locale}/profile`);
	}

	const result = await validateFormData(
		ACCOUNT.pick({
			email: true
		}),
		data
	);

	if (!result.success) {
		return result.state;
	}

	const { email } = result.data;

	const ip = await getClientIp();

	const throttleKeys = throttle.keysFor(
		PASSWORD_RESET_REQUEST_SCOPE,
		email,
		ip
	);

	try {
		if (await throttle.isLocked(throttleKeys)) {
			throw new CodedError(ERROR_CODE.TOO_MANY_ATTEMPTS);
		}

		await throttle.recordFailure(throttleKeys);

		if (await accountModel.isEmailVerified(email)) {
			const passwordReset = await passwordResetModel.create({
				email,
				nonce: secretService.nonce()
			});

			const token = await secretService.encrypt({
				email: passwordReset.email,
				nonce: passwordReset.nonce,
				expiresAt: new Date(passwordReset.expiresAt).toJSON()
			});

			const passwordAssistanceUrl = new URL(
				"/sessions/assistance/password",
				config.hostUrl
			);

			passwordAssistanceUrl.search = new URLSearchParams({
				email: passwordReset.email,
				token
			}).toString();

			await sendForgotPassword(
				await extractLocaleFromRequest(),
				email,
				passwordAssistanceUrl
			);
		}
	} catch (error: unknown) {
		return formStateFromError(error, result.values);
	}

	const query = new URLSearchParams({
		email
	});

	redirect(`/${locale}/sessions/assistance/password/prompt?${query}`);
};

export default initiateForgotPasswordResetAction;
