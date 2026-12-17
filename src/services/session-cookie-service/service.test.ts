import { beforeEach, describe, expect, it, vi } from "vitest";

import { clear, read, write } from "./service";

const state = vi.hoisted(() => ({
	cookies: new Map<string, string>(),
	delete: vi.fn(),
	failDelete: false,
	set: vi.fn()
}));

const configMock = vi.hoisted(() => ({
	sessionCookieOptions: {
		httpOnly: true,
		path: "/",
		sameSite: "lax" as const,
		secure: false
	},
	sessionName: "_session"
}));

const secretMock = vi.hoisted(() => ({
	decrypt: vi.fn(),
	encrypt: vi.fn()
}));

vi.mock("next/headers", () => ({
	cookies: async () => ({
		delete: async (name: string) => {
			if (state.failDelete) {
				throw new Error("Cookies are read-only");
			}

			state.delete(name);
			state.cookies.delete(name);
		},
		get: (name: string) =>
			state.cookies.has(name)
				? { value: state.cookies.get(name) }
				: undefined,
		set: (
			name: string,
			value: string,
			options: Record<string, unknown>
		) => {
			state.set(name, value, options);
			state.cookies.set(name, value);
		}
	})
}));

vi.mock("react", () => ({
	cache: <T>(fn: T) => fn
}));

vi.mock("../config-service/service", () => configMock);

vi.mock("../secret-service/service", () => secretMock);

describe("session-cookie-service", () => {
	beforeEach(() => {
		state.cookies.clear();
		state.delete.mockClear();
		state.failDelete = false;
		state.set.mockClear();
		secretMock.decrypt.mockReset();
		secretMock.encrypt.mockReset();
	});

	describe("write", () => {
		it("encrypts the payload and sets the session cookie", async () => {
			const expiresAt = new Date("2026-01-01T00:00:00.000Z");

			secretMock.encrypt.mockResolvedValue("sealed-token");

			await write("session-id", expiresAt);

			expect(secretMock.encrypt).toHaveBeenCalledWith("session-id");
			expect(state.set).toHaveBeenCalledWith("_session", "sealed-token", {
				...configMock.sessionCookieOptions,
				expires: expiresAt
			});
			expect(state.cookies.get("_session")).toBe("sealed-token");
		});
	});

	describe("read", () => {
		it("returns undefined when there is no session cookie", async () => {
			await expect(read()).resolves.toBeUndefined();
			expect(secretMock.decrypt).not.toHaveBeenCalled();
			expect(state.delete).not.toHaveBeenCalled();
		});

		it("returns the decrypted payload when the cookie is valid", async () => {
			state.cookies.set("_session", "sealed-token");
			secretMock.decrypt.mockResolvedValue("session-id");

			await expect(read()).resolves.toBe("session-id");
			expect(secretMock.decrypt).toHaveBeenCalledWith("sealed-token");
			expect(state.delete).not.toHaveBeenCalled();
		});

		it("treats an undecryptable cookie as logged out and clears it", async () => {
			state.cookies.set("_session", "corrupted-token");
			secretMock.decrypt.mockRejectedValue(new Error("Bad hmac value"));

			await expect(read()).resolves.toBeUndefined();
			expect(state.delete).toHaveBeenCalledWith("_session");
			expect(state.cookies.has("_session")).toBe(false);
		});

		it("still treats the request as logged out when the cookie cannot be cleared", async () => {
			state.cookies.set("_session", "corrupted-token");
			state.failDelete = true;
			secretMock.decrypt.mockRejectedValue(new Error("Bad hmac value"));

			await expect(read()).resolves.toBeUndefined();
		});
	});

	describe("clear", () => {
		it("deletes the session cookie", async () => {
			state.cookies.set("_session", "sealed-token");

			await clear();

			expect(state.delete).toHaveBeenCalledWith("_session");
			expect(state.cookies.has("_session")).toBe(false);
		});
	});
});
