import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod/v4";

import { useAppForm } from "@/hooks/app-form";

import Form, { extractFeedbackFrom } from "./Form";

vi.mock("@/i18n/client", () => ({
	useTranslation: () => ({ t: (key: string) => key })
}));

const NAME = z.object({
	name: z.string().min(3, "too-short")
});

function TestForm({
	action,
	defaultValue
}: {
	action: (data: FormData) => Promise<unknown>;
	defaultValue: string;
}) {
	const form = useAppForm({
		defaultValues: { name: defaultValue },
		validators: {
			onSubmit: NAME
		}
	});

	return (
		<Form {...{ action, form }} submitLabel="Submit">
			<form.AppField
				name="name"
				validators={{ onChange: NAME.shape.name }}
			>
				{(field) => <field.TextField label="Name" />}
			</form.AppField>
		</Form>
	);
}

const submit = (container: HTMLElement) => {
	fireEvent.submit(container.querySelector("form")!);
};

afterEach(cleanup);

describe("Form", () => {
	it("runs the form validator before calling the server action", async () => {
		const action = vi.fn<(data: FormData) => Promise<unknown>>();
		const { container } = render(
			<TestForm {...{ action }} defaultValue="" />
		);

		submit(container);

		await waitFor(() => {
			expect(screen.getByText("too-short")).toBeTruthy();
		});

		expect(action).not.toHaveBeenCalled();
	});

	it("submits the form data when validation passes", async () => {
		const action = vi.fn<(data: FormData) => Promise<unknown>>();
		action.mockResolvedValue(undefined);

		const { container } = render(
			<TestForm {...{ action }} defaultValue="" />
		);

		fireEvent.change(screen.getByLabelText(/Name/), {
			target: { value: "valid" }
		});
		submit(container);

		await waitFor(() => {
			expect(action).toHaveBeenCalledTimes(1);
		});

		expect(action.mock.calls[0][0].get("name")).toBe("valid");
	});

	it("resets the form after a successful submission", async () => {
		const action = vi.fn<(data: FormData) => Promise<unknown>>();
		action.mockResolvedValue(undefined);

		const { container } = render(
			<TestForm {...{ action }} defaultValue="default" />
		);

		const input = screen.getByLabelText(/Name/) as HTMLInputElement;

		fireEvent.change(input, { target: { value: "changed" } });
		submit(container);

		await waitFor(() => {
			expect(action).toHaveBeenCalledTimes(1);
			expect(input.value).toBe("default");
		});
	});
});

describe("extractFeedbackFrom", () => {
	it("uses bracket notation for nested array field paths", () => {
		expect(
			extractFeedbackFrom({
				issues: [
					{
						path: ["platforms", 0, "id"],
						message: "Required"
					}
				]
			})
		).toEqual({
			"platforms[0].id": [{ message: "Required", type: "negative" }]
		});
	});

	it("keeps dot notation for nested object field paths", () => {
		expect(
			extractFeedbackFrom({
				issues: [{ path: ["account", "email"], message: "Invalid" }]
			})
		).toEqual({
			"account.email": [{ message: "Invalid", type: "negative" }]
		});
	});

	it("uses bracket notation for coded error paths", () => {
		expect(
			extractFeedbackFrom({
				code: "duplicate-entry",
				name: "CodedError",
				path: ["platforms", 2, "name"]
			})
		).toEqual({
			"platforms[2].name": [
				{ message: "duplicate-entry", type: "negative" }
			]
		});
	});
});
