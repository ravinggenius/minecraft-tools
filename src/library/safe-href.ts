const SAFE_PROTOCOLS = new Set(["http:", "https:"]);

/**
 * Returns `true` when `href` points at a resource that is safe to navigate to.
 *
 * Relative and protocol-relative URLs are resolved against a placeholder HTTPS
 * origin, so they are accepted. Schemes that can execute script or embed
 * arbitrary content, such as `javascript:`, `data:`, and `vbscript:`, are
 * rejected. Anything the URL parser cannot make sense of is rejected too.
 */
export const isSafeHref = (href: string) => {
	try {
		return SAFE_PROTOCOLS.has(
			new URL(href, "https://example.invalid").protocol
		);
	} catch {
		return false;
	}
};
