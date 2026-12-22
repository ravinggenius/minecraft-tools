import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
	vi.unstubAllEnvs();
	vi.resetModules();
});

describe("cronSecret", () => {
	it("rejects secrets shorter than 16 characters", async () => {
		vi.stubEnv("CRON_SECRET", "123456789012345");

		await expect(import("./service")).rejects.toThrow();
	});

	it("accepts a 16-character secret", async () => {
		vi.stubEnv("CRON_SECRET", "1234567890123456");

		await expect(import("./service")).resolves.toMatchObject({
			cronSecret: "1234567890123456"
		});
	});
});
