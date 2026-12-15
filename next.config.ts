import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

// Next injects inline bootstrap scripts and styles, so `'unsafe-inline'` is
// required for both. This is a Next-compatible CSP rather than a strict one;
// tighten it with nonces if the framework permits it later. `'unsafe-eval'` and
// websocket connections are only needed by the development tooling; they are
// omitted from production.
const contentSecurityPolicy = [
	"default-src 'self'",
	`script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"}`,
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' data: blob:",
	"font-src 'self' data:",
	`connect-src 'self'${isProduction ? "" : " ws: wss:"}`,
	"object-src 'none'",
	"frame-src 'none'",
	"frame-ancestors 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"manifest-src 'self'",
	...(isProduction ? ["upgrade-insecure-requests"] : [])
].join("; ");

const securityHeaders = [
	{
		key: "Content-Security-Policy",
		value: contentSecurityPolicy
	},
	{
		key: "X-Content-Type-Options",
		value: "nosniff"
	},
	{
		key: "X-Frame-Options",
		value: "DENY"
	},
	{
		key: "Referrer-Policy",
		value: "strict-origin-when-cross-origin"
	},
	{
		key: "Permissions-Policy",
		value: "camera=(), geolocation=(), microphone=()"
	},
	// HSTS is only meaningful over HTTPS, which is not used in development.
	...(isProduction
		? [
				{
					key: "Strict-Transport-Security",
					value: "max-age=63072000; includeSubDomains; preload"
				}
			]
		: [])
];

export default {
	experimental: {
		authInterrupts: true
	},
	async headers() {
		return [
			{
				source: "/:path*",
				headers: securityHeaders
			}
		];
	},
	serverExternalPackages: ["@node-rs/argon2"],
	typedRoutes: true
} satisfies NextConfig;
