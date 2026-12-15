import { afterEach, describe, expect, it, vi } from "vitest";

import { compare, decrypt, encrypt, hash, nonce } from "./service";

const configMock = vi.hoisted(() => ({
	encryptionSecret: "x".repeat(32)
}));

vi.mock("../config-service/service", () => configMock);

const flipCharacter = (value: string, index: number) =>
	value.slice(0, index) +
	(value[index] === "A" ? "B" : "A") +
	value.slice(index + 1);

describe("secret-service", () => {
	afterEach(() => {
		configMock.encryptionSecret = "x".repeat(32);
	});

	describe("encrypt/decrypt", () => {
		it("round-trips a payload", async () => {
			const payload = { id: "account-id", nonce: "token-nonce" };
			const encrypted = await encrypt(payload);

			await expect(decrypt(encrypted)).resolves.toEqual(payload);
		});

		it.each([
			["an empty string", ""],
			["zero", 0],
			["null", null],
			["an array", [1, "two", { three: 3 }]],
			["a nested object", { a: { b: { c: ["d"] } } }],
			["unicode", "héllo 🌍 日本語"]
		])("round-trips %s", async (_label, payload) => {
			await expect(decrypt(await encrypt(payload))).resolves.toEqual(
				payload
			);
		});

		it("does not expose the payload", async () => {
			const encrypted = await encrypt("very-secret");

			expect(encrypted).not.toContain("very-secret");
		});

		it("seals the same payload differently each time", async () => {
			const payload = { id: "account-id" };

			expect(await encrypt(payload)).not.toBe(await encrypt(payload));
		});

		it("rejects a token sealed with another secret", async () => {
			const encrypted = await encrypt("very-secret");

			configMock.encryptionSecret = "y".repeat(32);

			await expect(decrypt(encrypted)).rejects.toThrow("Bad hmac value");
		});

		it("rejects a token with a modified prefix", async () => {
			const encrypted = await encrypt("very-secret");

			await expect(decrypt(flipCharacter(encrypted, 0))).rejects.toThrow(
				"Wrong mac prefix"
			);
		});

		it("rejects a token with a modified middle", async () => {
			const encrypted = await encrypt("very-secret");
			const middle = Math.floor(encrypted.length / 2);

			await expect(
				decrypt(flipCharacter(encrypted, middle))
			).rejects.toThrow("Bad hmac value");
		});

		it("rejects a token with a modified mac", async () => {
			const encrypted = await encrypt("very-secret");

			await expect(
				decrypt(flipCharacter(encrypted, encrypted.length - 1))
			).rejects.toThrow("Bad hmac value");
		});

		it("rejects a truncated token", async () => {
			const encrypted = await encrypt("very-secret");
			const half = Math.floor(encrypted.length / 2);

			await expect(decrypt(encrypted.slice(0, half))).rejects.toThrow(
				"Incorrect number of sealed components"
			);
		});

		it("rejects a token assembled from other tokens", async () => {
			const first = (await encrypt("first")).split("*");
			const second = (await encrypt("second")).split("*");
			const swapped = [
				...first.slice(0, -1),
				second[second.length - 1]
			].join("*");

			await expect(decrypt(swapped)).rejects.toThrow("Bad hmac value");
		});

		it.each([
			["an empty string", "", "Incorrect number of sealed components"],
			["garbage", "garbage", "Incorrect number of sealed components"],
			[
				"a token with too many components",
				"a*b*c*d*e*f*g*h",
				"Wrong mac prefix"
			],
			[
				"a token with malformed components",
				"Fe26.2**!!!*!!!*!!!**!!!*!!!",
				"Bad hmac value"
			]
		])("rejects %s", async (_label, sealed, message) => {
			await expect(decrypt(sealed)).rejects.toThrow(message);
		});
	});

	describe("nonce", () => {
		it("generates a 24 character alphanumeric string", () => {
			expect(nonce()).toMatch(/^[a-zA-Z0-9]{24}$/);
		});

		it("generates a different value each time", () => {
			expect(nonce()).not.toBe(nonce());
		});
	});

	describe("hash", () => {
		it("hashes passwords with argon2id", async () => {
			await expect(hash("correct horse battery staple")).resolves.toMatch(
				/^\$argon2id\$/
			);
		});

		it("salts each hash", async () => {
			const password = "correct horse battery staple";

			expect(await hash(password)).not.toBe(await hash(password));
		});
	});

	describe("compare", () => {
		it("accepts the password used to create the hash", async () => {
			const hashword = await hash("correct horse battery staple");

			await expect(
				compare("correct horse battery staple", hashword)
			).resolves.toBe(true);
		});

		it("accepts a hash written by the previous implementation", async () => {
			const hashword =
				"$argon2id$v=19$m=19456,t=2,p=1$IIQyDhtjreb23WLrTJhvrg$ptGvHuY7A35b11WlT2xFrFh5X+u70bvikAi7jMyM1HY";

			await expect(
				compare("correct horse battery staple", hashword)
			).resolves.toBe(true);
		});

		it("rejects any other password", async () => {
			const hashword = await hash("correct horse battery staple");

			await expect(compare("wrong password", hashword)).resolves.toBe(
				false
			);
		});
	});
});
