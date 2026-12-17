import { addDays } from "date-fns";
import { beforeEach, describe, expect, it, vi } from "vitest";

import markEmailAsVerifiedAction from "./mark-email-as-verified-action";

const redirectMock = vi.hoisted(() => vi.fn());

const accountModelMock = vi.hoisted(() => ({
	findByEmail: vi.fn(),
	markEmailAsVerified: vi.fn()
}));

const secretMock = vi.hoisted(() => ({
	decrypt: vi.fn()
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

vi.mock("@/domains/account/model", () => accountModelMock);

vi.mock("@/services/secret-service/service", () => secretMock);

const formData = (entries: Record<string, string>) => {
	const data = new FormData();

	for (const [key, value] of Object.entries(entries)) {
		data.set(key, value);
	}

	return data;
};

const account = {
	email: "player@example.com",
	emailVerifiedAt: null,
	id: "account-id",
	tokenNonce: "verification-nonce"
};

const validToken = {
	email: account.email,
	expiresAt: addDays(new Date(), 1).toJSON(),
	nonce: account.tokenNonce
};

describe("markEmailAsVerifiedAction", () => {
	beforeEach(() => {
		redirectMock.mockReset();
		accountModelMock.findByEmail.mockReset();
		accountModelMock.markEmailAsVerified.mockReset();
		secretMock.decrypt.mockReset();
	});

	it("verifies from the token alone without a session", async () => {
		secretMock.decrypt.mockResolvedValue(validToken);
		accountModelMock.findByEmail.mockResolvedValue(account);

		await markEmailAsVerifiedAction(
			undefined,
			formData({ token: "sealed-token" })
		);

		expect(accountModelMock.findByEmail).toHaveBeenCalledWith(
			account.email
		);
		expect(accountModelMock.markEmailAsVerified).toHaveBeenCalledWith(
			account.id
		);
		expect(redirectMock).toHaveBeenCalledWith("/en-US/profile");
	});

	it("returns a coded error when the token cannot be decrypted", async () => {
		secretMock.decrypt.mockRejectedValue(new Error("Bad hmac value"));

		const state = await markEmailAsVerifiedAction(
			undefined,
			formData({ token: "corrupted-token" })
		);

		expect(state?.errorMap?.onServer?.form).toBe(
			"The email or password is incorrect, or the link is invalid or expired."
		);
		expect(accountModelMock.findByEmail).not.toHaveBeenCalled();
		expect(accountModelMock.markEmailAsVerified).not.toHaveBeenCalled();
		expect(redirectMock).not.toHaveBeenCalled();
	});

	it("returns a coded error when the token payload is invalid", async () => {
		secretMock.decrypt.mockResolvedValue({ email: "not-an-email" });

		const state = await markEmailAsVerifiedAction(
			undefined,
			formData({ token: "sealed-token" })
		);

		expect(state?.errorMap?.onServer?.fields).toHaveProperty("email");
		expect(accountModelMock.findByEmail).not.toHaveBeenCalled();
		expect(redirectMock).not.toHaveBeenCalled();
	});

	it("rejects an expired token", async () => {
		secretMock.decrypt.mockResolvedValue({
			...validToken,
			expiresAt: addDays(new Date(), -1).toJSON()
		});
		accountModelMock.findByEmail.mockResolvedValue(account);

		const state = await markEmailAsVerifiedAction(
			undefined,
			formData({ token: "sealed-token" })
		);

		expect(state?.errorMap?.onServer?.form).toBe(
			"The email or password is incorrect, or the link is invalid or expired."
		);
		expect(accountModelMock.markEmailAsVerified).not.toHaveBeenCalled();
		expect(redirectMock).not.toHaveBeenCalled();
	});

	it("rejects a stale nonce", async () => {
		secretMock.decrypt.mockResolvedValue({
			...validToken,
			nonce: "old-nonce"
		});
		accountModelMock.findByEmail.mockResolvedValue(account);

		const state = await markEmailAsVerifiedAction(
			undefined,
			formData({ token: "sealed-token" })
		);

		expect(state?.errorMap?.onServer?.form).toBe(
			"The email or password is incorrect, or the link is invalid or expired."
		);
		expect(accountModelMock.markEmailAsVerified).not.toHaveBeenCalled();
		expect(redirectMock).not.toHaveBeenCalled();
	});

	it("rejects an already-verified account", async () => {
		secretMock.decrypt.mockResolvedValue(validToken);
		accountModelMock.findByEmail.mockResolvedValue({
			...account,
			emailVerifiedAt: new Date().toJSON()
		});

		const state = await markEmailAsVerifiedAction(
			undefined,
			formData({ token: "sealed-token" })
		);

		expect(state?.errorMap?.onServer?.form).toBe(
			"The email or password is incorrect, or the link is invalid or expired."
		);
		expect(accountModelMock.markEmailAsVerified).not.toHaveBeenCalled();
		expect(redirectMock).not.toHaveBeenCalled();
	});
});
