import { addMinutes } from "date-fns";

import CodedError, { ERROR_CODE } from "@/library/coded-error";
import * as config from "@/services/config-service/service";
import { VOID } from "@/services/datastore-service/schema";
import { pool, sql } from "@/services/datastore-service/service";
import * as secretService from "@/services/secret-service/service";

import { ACCOUNT } from "../account/schema";
import { LOGIN_SCOPE } from "../session/model";
import * as throttle from "../throttle/model";

import {
	PASSWORD_RESET,
	PASSWORD_RESET_RESET_ATTRS,
	PasswordReset,
	PasswordResetContext,
	PasswordResetResetAttrs
} from "./schema";

if (process.env.NEXT_RUNTIME === "nodejs") {
	await import("server-only");
}

export const create = async ({
	email,
	nonce
}: Pick<PasswordReset, "email" | "nonce">) => {
	const expiresAt = addMinutes(
		new Date(),
		config.sessionAssistancePasswordResetExpiryMinutes
	);

	return (await pool).one(sql.type(PASSWORD_RESET)`
		INSERT INTO
			password_resets (email, nonce, expires_at)
		VALUES
			(
				${email},
				${nonce},
				${expiresAt.toJSON()}
			)
		ON CONFLICT (email) DO UPDATE
		SET
			updated_at = DEFAULT,
			nonce = EXCLUDED.nonce,
			expires_at = EXCLUDED.expires_at
		RETURNING
			id,
			created_at,
			updated_at,
			expires_at,
			email,
			nonce
	`);
};

export const reset = async (
	attrs: PasswordResetResetAttrs,
	context: PasswordResetContext = {}
) => {
	const { email, nonce, password, passwordConfirmation } =
		await PASSWORD_RESET_RESET_ATTRS.parseAsync(attrs);

	if (passwordConfirmation !== password) {
		throw new CodedError(ERROR_CODE.CONFIRMATION_MISMATCH, {
			path: ["passwordConfirmation"]
		});
	}

	const hashword = await secretService.hash(password);
	const throttleKeys = throttle.keysFor(LOGIN_SCOPE, email, context.ip);

	return (await pool).transaction(async (transaction) => {
		const updatedAccount = await transaction.maybeOne(sql.type(
			ACCOUNT.pick({
				id: true
			})
		)`
			WITH
				resettable_account AS (
					SELECT
						a.id AS account_id
					FROM
						accounts AS a
						INNER JOIN password_resets AS pr ON a.email = pr.email
					WHERE
						a.email = ${email}::email
						AND a.email_verified_at IS NOT NULL
						AND a.email_verified_at <= now()
						AND pr.nonce = ${nonce}
						AND pr.expires_at > now()
				)
			UPDATE accounts
			SET
				hashword = ${hashword}
			FROM
				resettable_account
			WHERE
				id = resettable_account.account_id
			RETURNING
				id
		`);

		if (!updatedAccount) {
			return false;
		}

		await transaction.query(sql.type(VOID)`
			DELETE FROM sessions
			WHERE
				account_id = ${updatedAccount.id}
		`);

		await transaction.query(sql.type(VOID)`
			DELETE FROM password_resets
			WHERE
				email = ${email}::email
				AND nonce = ${nonce}
		`);

		await throttle.clear(throttleKeys, transaction);

		return true;
	});
};

export const clearExpired = async () => {
	await (
		await pool
	).query(sql.type(VOID)`
		DELETE FROM password_resets
		WHERE
			expires_at <= NOW()
	`);
};
