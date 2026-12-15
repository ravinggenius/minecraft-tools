import Iron from "@hapi/iron";
import { hash as argonHash, verify as argonVerify } from "@node-rs/argon2";
import { randomInt } from "node:crypto";

import * as config from "../config-service/service";

if (process.env.NEXT_RUNTIME === "nodejs") {
	await import("server-only");
}

const NONCE_ALPHABET =
	"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const NONCE_LENGTH = 24;

export const encrypt = (payload: unknown) =>
	Iron.seal(payload, config.encryptionSecret, Iron.defaults);

export const decrypt = (payloadRaw: string) =>
	Iron.unseal(
		payloadRaw,
		config.encryptionSecret,
		Iron.defaults
	) as Promise<unknown>;

export const nonce = () =>
	Array.from(
		{ length: NONCE_LENGTH },
		() => NONCE_ALPHABET[randomInt(NONCE_ALPHABET.length)]
	).join("");

// Node has no built-in Argon2, so password hashing stays on the Argon2id
// implementation recommended by Oslo's successor project.
export const hash = (password: string) => argonHash(password);

export const compare = (password: string, hashword: string) =>
	argonVerify(hashword, password);
