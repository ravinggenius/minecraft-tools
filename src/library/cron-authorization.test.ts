import { describe, expect, it, vi } from "vitest";

import { ensureCronAuthorized } from "./cron-authorization";

vi.mock("@/services/config-service/service", () => ({
	cronSecret: "very-secret"
}));

const request = (headers: Record<string, string> = {}) =>
	new Request("http://localhost/api/cron/sessions", { headers });

describe("ensureCronAuthorized", () => {
	it("rejects requests without an authorization header", () => {
		expect(ensureCronAuthorized(request())?.status).toBe(401);
	});

	it("rejects requests that use another scheme", () => {
		expect(
			ensureCronAuthorized(
				request({ authorization: "Basic very-secret" })
			)?.status
		).toBe(401);
	});

	it("rejects requests with the wrong secret", () => {
		expect(
			ensureCronAuthorized(
				request({ authorization: "Bearer not-the-secret" })
			)?.status
		).toBe(401);
	});

	it("rejects a secret shorter than the expected secret", () => {
		expect(
			ensureCronAuthorized(
				request({ authorization: "Bearer very-secre" })
			)?.status
		).toBe(401);
	});

	it("rejects a secret longer than the expected secret", () => {
		expect(
			ensureCronAuthorized(
				request({ authorization: "Bearer very-secret-extra" })
			)?.status
		).toBe(401);
	});

	it("accepts requests with the expected secret", () => {
		expect(
			ensureCronAuthorized(
				request({ authorization: "Bearer very-secret" })
			)
		).toBeNull();
	});
});
