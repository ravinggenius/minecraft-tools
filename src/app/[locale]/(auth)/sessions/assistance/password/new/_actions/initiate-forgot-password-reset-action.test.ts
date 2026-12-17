import { addMinutes } from "date-fns";
import { beforeEach, describe, expect, it, vi } from "vitest";

import initiateForgotPasswordResetAction from "./initiate-forgot-password-reset-action";

const redirectMock = vi.hoisted(() => vi.fn());

const accountModelMock = vi.hoisted(() => ({
	isEmailVerified: vi.fn()
}));

const throttleMock = vi.hoisted(() => ({
	isLocked: vi.fn(),
	keysFor: vi.fn((scope: string, email: string, ip?: string) => [
		`${scope}:account:${email}`,
		...(ip ? [`${scope}:ip:${ip}`] : [])
	]),
	recordFailure: vi.fn()
}));

const passwordResetModelMock = vi.hoisted(() => ({
	create: vi.fn()
}));

const sendForgotPasswordMock = vi.hoisted(() => vi.fn());

const requestIpMock = vi.hoisted(() => ({
	getClientIp: vi.fn()
}));

const sessionManagerMock = vi.hoisted(() => ({
	maybeProfileFromSession: vi.fn()
}));

const secretMock = vi.hoisted(() => ({
	encrypt: vi.fn(),
	nonce: vi.fn()
}));

vi.mock("next/navigation", () => ({
	redirect: redirectMock
}));

vi.mock("@/i18n/server", () => ({
	extractLocaleFromRequest: vi.fn(async () => "en-US"),
	loadPageTranslations: vi.fn(async () => ({
		t: (key: string) =>
			key === "too-many-attempts"
				? "Too many attempts. Please wait and try again."
				: key
	}))
}));

vi.mock("@/domains/account/model", () => accountModelMock);

vi.mock("@/domains/throttle/model", () => throttleMock);

vi.mock("@/domains/password-reset/model", () => passwordResetModelMock);

vi.mock("@/emails/forgot-password", () => ({
	default: sendForgotPasswordMock
}));

vi.mock("@/library/request-ip", () => requestIpMock);

vi.mock("@/library/session-manager", () => sessionManagerMock);

vi.mock("@/services/config-service/service", () => ({
	hostUrl: "https://minecrafttools.org"
}));

vi.mock("@/services/secret-service/service", () => secretMock);

const email = "player@example.com";

const formData = (entries: Record<string, string>) => {
	const data = new FormData();

	for (const [key, value] of Object.entries(entries)) {
		data.set(key, value);
	}

	return data;
};

describe("initiateForgotPasswordResetAction", () => {
	beforeEach(() => {
		redirectMock.mockReset();
		accountModelMock.isEmailVerified.mockReset();
		throttleMock.isLocked.mockReset();
		throttleMock.keysFor.mockClear();
		throttleMock.recordFailure.mockReset();
		passwordResetModelMock.create.mockReset();
		sendForgotPasswordMock.mockReset();
		requestIpMock.getClientIp.mockReset();
		requestIpMock.getClientIp.mockResolvedValue("203.0.113.7");
		sessionManagerMock.maybeProfileFromSession.mockReset();
		sessionManagerMock.maybeProfileFromSession.mockResolvedValue(undefined);
		secretMock.encrypt.mockReset();
		secretMock.nonce.mockReset();
		secretMock.nonce.mockReturnValue("reset-nonce");
	});

	it("returns a coded error without sending mail when throttled", async () => {
		throttleMock.isLocked.mockResolvedValue(true);

		const state = await initiateForgotPasswordResetAction(
			undefined,
			formData({ email })
		);

		expect(throttleMock.keysFor).toHaveBeenCalledWith(
			"password-reset-request",
			email,
			"203.0.113.7"
		);
		expect(throttleMock.isLocked).toHaveBeenCalledWith([
			"password-reset-request:account:player@example.com",
			"password-reset-request:ip:203.0.113.7"
		]);
		expect(throttleMock.recordFailure).not.toHaveBeenCalled();
		expect(accountModelMock.isEmailVerified).not.toHaveBeenCalled();
		expect(sendForgotPasswordMock).not.toHaveBeenCalled();
		expect(state?.errorMap?.onServer?.form).toBe(
			"Too many attempts. Please wait and try again."
		);
		expect(redirectMock).not.toHaveBeenCalled();
	});

	it("records a request and sends a reset email for a verified account", async () => {
		const expiresAt = addMinutes(new Date(), 10).toJSON();

		throttleMock.isLocked.mockResolvedValue(false);
		accountModelMock.isEmailVerified.mockResolvedValue(true);
		passwordResetModelMock.create.mockResolvedValue({
			email,
			expiresAt,
			nonce: "reset-nonce"
		});
		secretMock.encrypt.mockResolvedValue("sealed-token");

		await initiateForgotPasswordResetAction(undefined, formData({ email }));

		expect(throttleMock.recordFailure).toHaveBeenCalledWith([
			"password-reset-request:account:player@example.com",
			"password-reset-request:ip:203.0.113.7"
		]);
		expect(passwordResetModelMock.create).toHaveBeenCalledWith({
			email,
			nonce: "reset-nonce"
		});
		expect(sendForgotPasswordMock).toHaveBeenCalledTimes(1);
		expect(
			sendForgotPasswordMock.mock.calls[0]?.[2]?.searchParams.get("email")
		).toBe(email);
		expect(redirectMock).toHaveBeenCalledWith(
			`/en-US/sessions/assistance/password/prompt?${new URLSearchParams({ email })}`
		);
	});

	it("records a request but sends no email for an unverified account", async () => {
		throttleMock.isLocked.mockResolvedValue(false);
		accountModelMock.isEmailVerified.mockResolvedValue(false);

		await initiateForgotPasswordResetAction(undefined, formData({ email }));

		expect(throttleMock.recordFailure).toHaveBeenCalled();
		expect(passwordResetModelMock.create).not.toHaveBeenCalled();
		expect(sendForgotPasswordMock).not.toHaveBeenCalled();
		expect(redirectMock).toHaveBeenCalledWith(
			`/en-US/sessions/assistance/password/prompt?${new URLSearchParams({ email })}`
		);
	});
});
