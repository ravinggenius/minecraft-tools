import { headers } from "next/headers";

import * as config from "@/services/config-service/service";

/**
 * Reads the client IP from the header configured for the host. Only trusted
 * hosts are expected to overwrite the header instead of passing through
 * client-supplied values, so on other hosts per-IP throttling is skipped rather
 * than trusting a spoofable value.
 */
export const getClientIp = async () => {
	try {
		if (!config.isTrustedHost) {
			return undefined;
		}

		const forwarded = (await headers()).get(config.trustedClientIpHeader);

		if (!forwarded) {
			return undefined;
		}

		const [first] = forwarded.split(",");

		return first?.trim() || undefined;
	} catch {
		return undefined;
	}
};
