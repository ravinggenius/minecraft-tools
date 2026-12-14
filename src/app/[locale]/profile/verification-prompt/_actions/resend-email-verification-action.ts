import { addDays } from "date-fns";
import { redirect, RedirectType } from "next/navigation";

import * as accountModel from "@/domains/account/model";
import sendAddressVerification from "@/emails/address-verification";
import { extractLocaleFromRequest } from "@/i18n/server";
import { formStateFromError } from "@/library/form-state";
import type { ServerAction } from "@/library/server-action";
import { maybeProfileFromSession } from "@/library/session-manager";
import * as config from "@/services/config-service/service";
import * as secretService from "@/services/secret-service/service";

const resendEmailVerificationAction: ServerAction = async () => {
	"use server";

	const maybeProfile = await maybeProfileFromSession();

	const locale = await extractLocaleFromRequest();

	if (!maybeProfile) {
		redirect(`/${locale}/profile`);
	}

	try {
		const account = await accountModel.updateVerificationNonce(
			maybeProfile.id,
			secretService.nonce()
		);

		const token = await secretService.encrypt({
			email: account.email,
			nonce: account.tokenNonce,
			expiresAt: addDays(
				new Date(),
				config.emailVerificationExpiryDays
			).toJSON()
		});

		const verificationUrl = new URL(
			"/profile/verification",
			config.hostUrl
		);

		verificationUrl.search = new URLSearchParams({
			email: account.email,
			token
		}).toString();

		await sendAddressVerification(locale, account.email, verificationUrl);
	} catch (error: unknown) {
		return formStateFromError(error, undefined);
	}

	// hack to force the page to reload so the timer to show/hide
	// the resubmit form is properly reset. simply doing nothing
	// or redirecting to /profile/verification-prompt does not work
	redirect(`/${locale}/profile`, RedirectType.replace);
};

export default resendEmailVerificationAction;
