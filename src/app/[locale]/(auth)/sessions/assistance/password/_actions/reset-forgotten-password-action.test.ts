import { addMinutes } from "date-fns";
import { beforeEach, describe, expect, it, vi } from "vitest";

import resetForgottenPasswordAction from "./reset-forgotten-password-action";

const redirectMock = vi.hoisted(() => vi.fn());

const passwordResetModelMock = vi.hoisted(() => ({
	reset: vi.fn()
}));

const sessionModelMock = vi.hoisted(() => ({
	create: vi.fn()
}));

const secretMock = vi.hoisted(() => ({
	decrypt: vi.fn()
}));

const requestIpMock = vi.hoisted(() => ({
	getClientIp: vi.fn()
}));

const sessionManagerMock = vi.hoisted(() => ({
	maybeProfileFromSession: vi.fn(),
	writeSessionCookie: vi.fn()
}));

vi.mock("next/navigation", () => ({
	redirect: redirectMock
}));

vi.mock("@/i18n/server", () => ({
	extractLocaleFromRequest: vi.fn(async () => "en-US"),
	loadPageTranslations: vi.fn(async () => ({
		t: (key: string) =>
			key === "credentials-invalid"
				? "The email or password is incorrect, or the link is invalid or expired."
				: key
	}))
}));

vi.mock("@/domains/password-reset/model", () => passwordResetModelMock);

vi.mock("@/domains/session/model", () => sessionModelMock);

vi.mock("@/services/secret-service/service", () => secretMock);

vi.mock("@/library/request-ip", () => requestIpMock);

vi.mock("@/library/session-manager", () => sessionManagerMock);

const password = "StrongPass1!";

const formData = (entries: Record<string, string>) => {
	const data = new FormData();

	for (const [key, value] of Object.entries(entries)) {
		data.set(key, value);
	}

	return data;
};

const email = "player@example.com";

const validToken = {
	email,
	expiresAt: addMinutes(new Date(), 10).toJSON(),
	nonce: "reset-nonce"
};

const validForm = {
	email,
	password,
	passwordConfirmation: password,
	token: "sealed-token"
};

const session = {
	accountId: "account-id",
	expiresAt: addMinutes(new Date(), 30).toJSON(),
	id: "session-id"
};

describe("resetForgottenPasswordAction", () => {
	beforeEach(() => {
		redirectMock.mockReset();
		passwordResetModelMock.reset.mockReset();
		sessionModelMock.create.mockReset();
		secretMock.decrypt.mockReset();
		requestIpMock.getClientIp.mockReset();
		requestIpMock.getClientIp.mockResolvedValue("203.0.113.7");
		sessionManagerMock.maybeProfileFromSession.mockReset();
		sessionManagerMock.writeSessionCookie.mockReset();
		sessionManagerMock.maybeProfileFromSession.mockResolvedValue(undefined);
	});

	it("returns a coded error when the token cannot be decrypted", async () => {
		secretMock.decrypt.mockRejectedValue(new Error("Bad hmac value"));

		const state = await resetForgottenPasswordAction(
			undefined,
			formData(validForm)
		);

		expect(state?.errorMap?.onServer?.form).toBe(
			"The email or password is incorrect, or the link is invalid or expired."
		);
		expect(passwordResetModelMock.reset).not.toHaveBeenCalled();
		expect(redirectMock).not.toHaveBeenCalled();
	});

	it("returns a coded error when the token is expired", async () => {
		secretMock.decrypt.mockResolvedValue({
			...validToken,
			expiresAt: addMinutes(new Date(), -1).toJSON()
		});

		const state = await resetForgottenPasswordAction(
			undefined,
			formData(validForm)
		);

		expect(state?.errorMap?.onServer?.form).toBe(
			"The email or password is incorrect, or the link is invalid or expired."
		);
		expect(passwordResetModelMock.reset).not.toHaveBeenCalled();
		expect(redirectMock).not.toHaveBeenCalled();
	});

	it("returns a coded error when the token belongs to another email", async () => {
		secretMock.decrypt.mockResolvedValue({
			...validToken,
			email: "other@example.com"
		});

		const state = await resetForgottenPasswordAction(
			undefined,
			formData(validForm)
		);

		expect(state?.errorMap?.onServer?.form).toBe(
			"The email or password is incorrect, or the link is invalid or expired."
		);
		expect(passwordResetModelMock.reset).not.toHaveBeenCalled();
		expect(redirectMock).not.toHaveBeenCalled();
	});

	it("returns a coded error when the reset is rejected by the model", async () => {
		secretMock.decrypt.mockResolvedValue(validToken);
		passwordResetModelMock.reset.mockResolvedValue(false);

		const state = await resetForgottenPasswordAction(
			undefined,
			formData(validForm)
		);

		expect(state?.errorMap?.onServer?.form).toBe(
			"The email or password is incorrect, or the link is invalid or expired."
		);
		expect(sessionModelMock.create).not.toHaveBeenCalled();
		expect(redirectMock).not.toHaveBeenCalled();
	});

	it("resets the password, signs in, and redirects on success", async () => {
		secretMock.decrypt.mockResolvedValue(validToken);
		passwordResetModelMock.reset.mockResolvedValue(true);
		sessionModelMock.create.mockResolvedValue(session);

		await resetForgottenPasswordAction(undefined, formData(validForm));

		expect(passwordResetModelMock.reset).toHaveBeenCalledWith(
			{
				email,
				nonce: validToken.nonce,
				password,
				passwordConfirmation: password
			},
			{ ip: "203.0.113.7" }
		);
		expect(sessionModelMock.create).toHaveBeenCalledWith(
			{
				email,
				password
			},
			{ ip: "203.0.113.7" }
		);
		expect(sessionManagerMock.writeSessionCookie).toHaveBeenCalledWith(
			session
		);
		expect(redirectMock).toHaveBeenCalledWith("/en-US/profile");
	});

	it("does not create a session when the reset is rejected", async () => {
		secretMock.decrypt.mockResolvedValue(validToken);
		passwordResetModelMock.reset.mockResolvedValue(false);

		await resetForgottenPasswordAction(undefined, formData(validForm));

		expect(sessionModelMock.create).not.toHaveBeenCalled();
	});
});
