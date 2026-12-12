import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import ObjectSelect from "./ObjectSelect";

const OPTIONS = [{ id: "first-id" }, { id: "second-id" }];

afterEach(cleanup);

describe("ObjectSelect", () => {
	it("renders the blank option with an explicit value", () => {
		const { container } = render(
			<ObjectSelect
				includeBlank
				name="option"
				onChange={vi.fn()}
				options={OPTIONS}
				serialize={({ id }) => id}
				value={undefined}
			>
				{({ id }) => id}
			</ObjectSelect>
		);

		const select = container.querySelector("select")!;

		expect(select.value).toBe("");
		expect(select.options[0].value).toBe("");
	});

	it("maps the blank option back to undefined", () => {
		const onChange = vi.fn();

		render(
			<ObjectSelect
				includeBlank
				name="option"
				{...{ onChange }}
				options={OPTIONS}
				serialize={({ id }) => id}
				value="first-id"
			>
				{({ id }) => id}
			</ObjectSelect>
		);

		const select = screen.getByRole("combobox") as HTMLSelectElement;

		fireEvent.change(select, { target: { value: "" } });

		expect(onChange).toHaveBeenLastCalledWith(undefined);
	});

	it("passes the selected option id to onChange", () => {
		const onChange = vi.fn();

		render(
			<ObjectSelect
				includeBlank
				name="option"
				{...{ onChange }}
				options={OPTIONS}
				serialize={({ id }) => id}
				value="first-id"
			>
				{({ id }) => id}
			</ObjectSelect>
		);

		const select = screen.getByRole("combobox") as HTMLSelectElement;

		fireEvent.change(select, { target: { value: "second-id" } });

		expect(onChange).toHaveBeenLastCalledWith("second-id");
	});

	it("renders a blank option when no value is selected", () => {
		const { container } = render(
			<ObjectSelect
				name="option"
				onChange={vi.fn()}
				options={OPTIONS}
				serialize={({ id }) => id}
				value={undefined}
			>
				{({ id }) => id}
			</ObjectSelect>
		);

		const select = container.querySelector("select")!;

		expect(select.value).toBe("");
		expect(select.options[0].value).toBe("");
	});

	it("omits the blank option when a value is selected", () => {
		const { container } = render(
			<ObjectSelect
				name="option"
				onChange={vi.fn()}
				options={OPTIONS}
				serialize={({ id }) => id}
				value="first-id"
			>
				{({ id }) => id}
			</ObjectSelect>
		);

		const select = container.querySelector("select")!;

		expect(select.value).toBe("first-id");
		expect(
			Array.from(select.options).some(({ value }) => value === "")
		).toBe(false);
	});
});
