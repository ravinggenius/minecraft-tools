import classNames from "classnames";
import { ChangeEvent, ReactNode, SelectHTMLAttributes } from "react";

import { Identity } from "@/services/datastore-service/schema";

import styles from "./ObjectSelect.module.scss";

export type Option = Identity;

export default function ObjectSelect<TOption extends Option>({
	children,
	className,
	includeBlank = false,
	onChange,
	options,
	serialize,
	value,
	...selectProps
}: {
	children: (option: TOption) => ReactNode;
	className?: string;
	includeBlank?: boolean;
	name: NonNullable<SelectHTMLAttributes<HTMLSelectElement>["name"]>;
	onChange: (optionId: TOption["id"] | undefined) => void;
	options: ReadonlyArray<TOption>;
	serialize: (option: TOption) => TOption["id"];
	value: TOption["id"] | undefined;
} & Omit<
	SelectHTMLAttributes<HTMLSelectElement>,
	"children" | "name" | "onChange" | "value"
>) {
	const handleChange = ({
		target: { value: optionId }
	}: ChangeEvent<HTMLSelectElement>) => {
		onChange(optionId === "" ? undefined : optionId);
	};

	// A controlled select whose value has no matching option shows a
	// selection the browser cannot submit. If there is no selected value, the
	// empty option must exist even when the caller did not ask for it.
	const showBlank = includeBlank || value === undefined;

	return (
		<select
			{...selectProps}
			className={classNames(styles.select, className)}
			onChange={handleChange}
			value={value ?? ""}
		>
			{showBlank ? <option value="" /> : null}

			{options.map((option) => (
				<option key={serialize(option)} value={serialize(option)}>
					{children(option)}
				</option>
			))}
		</select>
	);
}
