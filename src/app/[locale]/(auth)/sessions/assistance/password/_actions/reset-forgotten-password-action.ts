import { redirect } from "next/navigation";

import * as passwordResetModel from "@/domains/password-reset/model";
import * as sessionModel from "@/domains/session/model";
import { extractLocaleFromRequest } from "@/i18n/server";
import CodedError, { ERROR_CODE } from "@/library/coded-error";
import { formStateFromError, validateFormData } from "@/library/form-state";
import { getClientIp } from "@/library/request-ip";
import type { ServerAction } from "@/library/server-action";
import {
	maybeProfileFromSession,
	writeSessionCookie
} from "@/library/session-manager";
import * as secretService from "@/services/secret-service/service";

import { DATA, TOKEN } from "../schema";

const resetForgottenPasswordAction: ServerAction = async (
	_previousState,
	data
) => {
	"use server";

	const maybeProfile = await maybeProfileFromSession();

	const locale = await extractLocaleFromRequest();

	const ip = await getClientIp();

	if (maybeProfile) {
		redirect(`/${locale}/profile`);
	}

	const result = await validateFormData(DATA, data);

	if (!result.success) {
		return result.state;
	}

	const { email, token, password, passwordConfirmation } = result.data;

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

	if (
		decrypted.data.email !== email ||
		new Date(decrypted.data.expiresAt) <= new Date()
	) {
		return formStateFromError(
			new CodedError(ERROR_CODE.CREDENTIALS_INVALID),
			result.values
		);
	}

	try {
		const isChanged = await passwordResetModel.reset(
			{
				email: decrypted.data.email,
				nonce: decrypted.data.nonce,
				password,
				passwordConfirmation
			},
			{ ip }
		);

		if (!isChanged) {
			return formStateFromError(
				new CodedError(ERROR_CODE.CREDENTIALS_INVALID),
				result.values
			);
		}

		const session = await sessionModel.create(
			{
				email,
				password
			},
			{ ip }
		);

		await writeSessionCookie(session);
	} catch (error: unknown) {
		return formStateFromError(error, result.values);
	}

	redirect(`/${locale}/profile`);
};

export default resetForgottenPasswordAction;
