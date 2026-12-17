import { redirect } from "next/navigation";

import * as accountModel from "@/domains/account/model";
import { extractLocaleFromRequest } from "@/i18n/server";
import CodedError, { ERROR_CODE } from "@/library/coded-error";
import { formStateFromError, validateFormData } from "@/library/form-state";
import type { ServerAction } from "@/library/server-action";
import * as secretService from "@/services/secret-service/service";

import { DATA, TOKEN } from "./mark-email-as-verified-action.schema";

const markEmailAsVerifiedAction: ServerAction = async (
	_previousState,
	data
) => {
	"use server";

	const locale = await extractLocaleFromRequest();

	const result = await validateFormData(DATA, data);

	if (!result.success) {
		return result.state;
	}

	const { token } = result.data;

	let payload: unknown;

	try {
		payload = await secretService.decrypt(token);
	} catch (error: unknown) {
		return formStateFromError(
			new CodedError(ERROR_CODE.CREDENTIALS_INVALID, {
				cause: error instanceof Error ? error : undefined
			}),
			result.values
		);
	}

	const decrypted = await TOKEN.safeParseAsync(payload);

	if (!decrypted.success) {
		return formStateFromError(decrypted.error, result.values);
	}

	const account = await accountModel.findByEmail(decrypted.data.email);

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
