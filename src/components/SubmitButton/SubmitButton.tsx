"use client";

import { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

import Button from "@/components/Button/Button";

export default function SubmitButton({
	className,
	label,
	variant = "primary"
}: Partial<Pick<ComponentProps<typeof Button>, "className" | "variant">> & {
	label: ComponentProps<typeof Button>["children"];
}) {
	const { pending } = useFormStatus();

	return (
		<Button {...{ className, variant }} disabled={pending} type="submit">
			{label}
		</Button>
	);
}
