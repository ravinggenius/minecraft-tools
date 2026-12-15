import { redirect } from "next/navigation";

import * as accountModel from "@/domains/account/model";
import { extractLocaleFromRequest } from "@/i18n/server";
import CodedError, { ERROR_CODE } from "@/library/coded-error";
import { formStateFromError, validateFormData } from "@/library/form-state";
import type { ServerAction } from "@/library/server-action";
import { maybeProfileFromSession } from "@/library/session-manager";
import * as secretService from "@/services/secret-service/service";

import { DATA, TOKEN } from "./mark-email-as-verified-action.schema";

const markEmailAsVerifiedAction: ServerAction = async (
	_previousState,
	data
) => {
	"use server";

	const maybeProfile = await maybeProfileFromSession();

	const locale = await extractLocaleFromRequest();

	if (!maybeProfile) {
		redirect(`/${locale}/profile`);
	}

	const result = await validateFormData(DATA, data);

	if (!result.success) {
		return result.state;
	}

	const { email, token } = result.data;

	const account = await accountModel.findByEmail(email);

	const decrypted = await TOKEN.safeParseAsync(
		await secretService.decrypt(token)
	);

	if (!decrypted.success) {
		return formStateFromError(decrypted.error, result.values);
	}

	if (
		account &&
		!account.emailVerifiedAt &&
		account.tokenNonce &&
		decrypted.data.email === account.email &&
		decrypted.data.nonce === account.tokenNonce &&
		new Date(decrypted.data.expiresAt) > new Date()
	) {
		await accountModel.markEmailAsVerified(account.id);
	} else {
		const error = new CodedError(ERROR_CODE.CREDENTIALS_INVALID);

		return formStateFromError(error, result.values);
	}

	redirect(`/${locale}/profile`);
};

export default markEmailAsVerifiedAction;
