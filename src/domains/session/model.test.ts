import { beforeEach, describe, expect, it, vi } from "vitest";

import { create } from "./model";

const accountModelMock = vi.hoisted(() => ({
	findByEmail: vi.fn()
}));

const secretMock = vi.hoisted(() => ({
	compare: vi.fn()
}));

const throttleMock = vi.hoisted(() => ({
	clear: vi.fn(),
	isLocked: vi.fn(),
	keysFor: vi.fn((scope: string, email: string, ip?: string) => [
		`${scope}:account:${email.toLowerCase()}`,
		...(ip ? [`${scope}:ip:${ip}`] : [])
	]),
	recordFailure: vi.fn()
}));

const sessionRow = {
	accountId: "account-id",
	createdAt: new Date().toJSON(),
	expiresAt: new Date(Date.now() + 60_000).toJSON(),
	id: "session-id",
	updatedAt: new Date().toJSON()
};

const poolMock = vi.hoisted(() => ({
	one: vi.fn(async () => sessionRow)
}));

vi.mock("@/services/config-service/service", () => ({
	sessionMaxAgeSeconds: 3600
}));

vi.mock("@/services/secret-service/service", () => secretMock);

vi.mock("@/services/datastore-service/service", async () => {
	const { sql } = await import("slonik");

	return { pool: poolMock, sql };
});

vi.mock("../account/model", () => accountModelMock);

vi.mock("../throttle/model", () => throttleMock);

const credentials = {
	email: "player@example.com",
	password: "StrongPass1!"
};

const account = {
	email: credentials.email,
	hashword: "hashword",
	id: "account-id"
};

describe("session model create", () => {
	beforeEach(() => {
		accountModelMock.findByEmail.mockReset();
		secretMock.compare.mockReset();
		throttleMock.clear.mockReset();
		throttleMock.isLocked.mockReset();
		throttleMock.recordFailure.mockReset();
		poolMock.one.mockClear();
		throttleMock.isLocked.mockResolvedValue(false);
		throttleMock.recordFailure.mockResolvedValue(false);
	});

	it("rejects locked account or ip before checking credentials", async () => {
		throttleMock.isLocked.mockResolvedValue(true);

		await expect(
			create(credentials, { ip: "203.0.113.7" })
		).rejects.toMatchObject({ code: "too-many-attempts" });

		expect(throttleMock.isLocked).toHaveBeenCalledWith([
			"login:account:player@example.com",
			"login:ip:203.0.113.7"
		]);
		expect(accountModelMock.findByEmail).not.toHaveBeenCalled();
		expect(secretMock.compare).not.toHaveBeenCalled();
	});

	it("records a throttled failure for an unknown account", async () => {
		accountModelMock.findByEmail.mockResolvedValue(undefined);

		await expect(
			create(credentials, { ip: "203.0.113.7" })
		).rejects.toMatchObject({ code: "credentials-invalid" });

		expect(throttleMock.recordFailure).toHaveBeenCalledWith([
			"login:account:player@example.com",
			"login:ip:203.0.113.7"
		]);
		expect(poolMock.one).not.toHaveBeenCalled();
	});

	it("records a throttled failure for a wrong password", async () => {
		accountModelMock.findByEmail.mockResolvedValue(account);
		secretMock.compare.mockResolvedValue(false);

		await expect(
			create(credentials, { ip: "203.0.113.7" })
		).rejects.toMatchObject({ code: "credentials-invalid" });

		expect(throttleMock.recordFailure).toHaveBeenCalled();
		expect(throttleMock.clear).not.toHaveBeenCalled();
		expect(poolMock.one).not.toHaveBeenCalled();
	});

	it("clears failures and creates a session after a valid password", async () => {
		accountModelMock.findByEmail.mockResolvedValue(account);
		secretMock.compare.mockResolvedValue(true);

		await expect(
			create(credentials, { ip: "203.0.113.7" })
		).resolves.toEqual(sessionRow);

		expect(throttleMock.clear).toHaveBeenCalledWith([
			"login:account:player@example.com",
			"login:ip:203.0.113.7"
		]);
		expect(throttleMock.recordFailure).not.toHaveBeenCalled();
		expect(poolMock.one).toHaveBeenCalledTimes(1);
	});
});
