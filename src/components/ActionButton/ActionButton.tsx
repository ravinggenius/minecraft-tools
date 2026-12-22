"use client";

import { ComponentProps } from "react";

import Form from "../Form/Form";

export default function ActionButton({
	action,
	className,
	label,
	variant
}: Pick<ComponentProps<typeof Form>, "action" | "className"> & {
	label: ComponentProps<typeof Form>["submitLabel"];
	variant?: ComponentProps<typeof Form>["submitVariant"];
}) {
	return (
		<Form
			{...{ action, className }}
			submitLabel={label}
			submitVariant={variant}
		/>
	);
}
