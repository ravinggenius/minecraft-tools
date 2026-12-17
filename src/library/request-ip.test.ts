import { beforeEach, describe, expect, it, vi } from "vitest";

import { getClientIp } from "./request-ip";

const configMock = vi.hoisted(() => ({
	isTrustedHost: true,
	trustedClientIpHeader: "x-client-ip"
}));

const headersMock = vi.hoisted(() => ({
	headers: vi.fn()
}));

vi.mock("@/services/config-service/service", () => configMock);

vi.mock("next/headers", () => headersMock);

beforeEach(() => {
	configMock.isTrustedHost = true;
	configMock.trustedClientIpHeader = "x-client-ip";
	headersMock.headers.mockReset();
	headersMock.headers.mockResolvedValue(new Headers());
});

describe("getClientIp", () => {
	it("uses the first address from the configured client IP header", async () => {
		headersMock.headers.mockResolvedValue(
			new Headers({
				"x-client-ip": "203.0.113.7, 10.0.0.2"
			})
		);

		await expect(getClientIp()).resolves.toBe("203.0.113.7");
	});

	it("ignores headers other than the configured client IP header", async () => {
		headersMock.headers.mockResolvedValue(
			new Headers({
				"x-forwarded-for": "203.0.113.7",
				"x-real-ip": "198.51.100.4"
			})
		);

		await expect(getClientIp()).resolves.toBeUndefined();
	});

	it("does not trust forwarding headers outside a trusted host", async () => {
		configMock.isTrustedHost = false;

		headersMock.headers.mockResolvedValue(
			new Headers({
				"x-client-ip": "203.0.113.7"
			})
		);

		await expect(getClientIp()).resolves.toBeUndefined();
	});

	it("returns undefined when the configured header is absent", async () => {
		await expect(getClientIp()).resolves.toBeUndefined();
	});

	it("returns undefined when reading headers fails", async () => {
		headersMock.headers.mockRejectedValue(new Error("no request"));

		await expect(getClientIp()).resolves.toBeUndefined();
	});
});
