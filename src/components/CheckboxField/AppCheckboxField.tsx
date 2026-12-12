"use client";

import { omit } from "rambda";
import {
	ChangeEventHandler,
	ComponentProps,
	FocusEventHandler,
	useId,
	useState
} from "react";

import { useFieldContext } from "@/hooks/app-form";

import { FieldMeta } from "../Field/Field";
import { fieldFeedback } from "../Field/field-feedback";

import CheckboxField from "./CheckboxField";

export default function AppCheckboxField(
	props: Omit<
		ComponentProps<typeof CheckboxField>,
		| "checked"
		| "feedback"
		| "id"
		| "meta"
		| "name"
		| "onBlur"
		| "onChange"
		| "onFocus"
	> &
		Partial<Pick<ComponentProps<typeof CheckboxField>, "id">>
) {
	const id = useId();

	const field = useFieldContext<boolean>();

	const [isFocused, setIsFocused] = useState(false);

	const handleChange: ChangeEventHandler<HTMLInputElement> = ({
		target: { checked }
	}) => field.handleChange(checked);

	const handleFocus: FocusEventHandler<HTMLInputElement> = () => {
		setIsFocused(true);
	};

	const handleBlur: FocusEventHandler<HTMLInputElement> = () => {
		field.handleBlur();
		setIsFocused(false);
	};

	return (
		<CheckboxField
			{...props}
			checked={Boolean(field.state.value)}
			feedback={fieldFeedback(field.state.meta)}
			id={props.id ?? id}
			meta={
				{
					...omit(["errors", "errorMap", "errorSourceMap"])(
						field.state.meta
					),
					isFocused
				} satisfies FieldMeta as FieldMeta
			}
			name={field.name}
			onChange={handleChange}
			onFocus={handleFocus}
			onBlur={handleBlur}
		/>
	);
}
