import { SVGProps } from "react";

export default function Icon({
	className,
	code,
	...props
}: {
	className: string;
	code: "box" | "cross";
} & Omit<SVGProps<SVGSVGElement>, "className">) {
	const isLabelled =
		Boolean(props["aria-label"]) &&
		props["aria-hidden"] !== true &&
		props["aria-hidden"] !== "true";

	return (
		<svg
			{...props}
			role={props.role ?? (isLabelled ? "img" : undefined)}
			{...{ className }}
			xmlns="http://www.w3.org/2000/svg"
			width="24"
			height="24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
		>
			{code === "box" ? <path d="M3 3L18 3L18 18L3 18L3 3" /> : null}

			{code === "cross" ? <path d="M18 6 6 18M6 6l12 12" /> : null}
		</svg>
	);
}
