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

	it("renders form-level client errors that do not belong to a field", async () => {
		const action = vi.fn<(data: FormData) => Promise<unknown>>();

		const PASSWORDS = z
			.object({
				confirmation: z.string(),
				password: z.string()
			})
			.refine(
				({ confirmation, password }) => confirmation === password,
				"passwords-mismatch"
			);

		function PasswordForm() {
			const form = useAppForm({
				defaultValues: { confirmation: "one", password: "two" },
				validators: { onSubmit: PASSWORDS }
			});

			return (
				<Form {...{ action, form }} submitLabel="Submit">
					<form.AppField name="password">
						{(field) => <field.TextField label="Password" />}
					</form.AppField>

					<form.AppField name="confirmation">
						{(field) => <field.TextField label="Confirmation" />}
					</form.AppField>
				</Form>
			);
		}

		const { container } = render(<PasswordForm />);

		submit(container);

		await waitFor(() => {
			expect(screen.getByText("passwords-mismatch")).toBeTruthy();
		});

		expect(action).not.toHaveBeenCalled();
	});

	it("renders nested server errors on the matching field", async () => {
		const action = vi.fn<(data: FormData) => Promise<unknown>>();
		action.mockResolvedValue({
			issues: [{ message: "server-error", path: ["platforms", 0, "id"] }]
		});

		function NestedForm() {
			const form = useAppForm({
				defaultValues: { platforms: [{ id: "" }] }
			});

			return (
				<Form {...{ action, form }} submitLabel="Submit">
					<form.AppField name="platforms[0].id">
						{(field) => <field.TextField label="Platform" />}
					</form.AppField>
				</Form>
			);
		}

		const { container } = render(<NestedForm />);

		submit(container);

		await waitFor(() => {
			expect(action).toHaveBeenCalledTimes(1);
			expect(screen.getByText("server-error")).toBeTruthy();
		});
	});

	it("replaces a server error with the current client error", async () => {
		const action = vi.fn<(data: FormData) => Promise<unknown>>();
		action.mockResolvedValue({
			issues: [{ message: "server-error", path: ["name"] }]
		});

		function StaleErrorForm() {
			const form = useAppForm({
				defaultValues: { name: "valid" }
			});

			return (
				<Form {...{ action, form }} submitLabel="Submit">
					<form.AppField
						name="name"
						validators={{
							onChange: z.string().min(3, "too-short")
						}}
					>
						{(field) => <field.TextField label="Name" />}
					</form.AppField>
				</Form>
			);
		}

		const { container } = render(<StaleErrorForm />);

		submit(container);

		await waitFor(() => {
			expect(screen.getByText("server-error")).toBeTruthy();
		});

		fireEvent.change(screen.getByLabelText(/Name/), {
			target: { value: "a" }
		});

		await waitFor(() => {
			expect(screen.getByText("too-short")).toBeTruthy();
		});

		expect(screen.queryByText("server-error")).toBeNull();
	});

	it("renders form-level server errors", async () => {
		const action = vi.fn<(data: FormData) => Promise<unknown>>();
		action.mockResolvedValue({ code: "duplicate-entry" });

		function ServerFormErrorForm() {
			const form = useAppForm({ defaultValues: { name: "valid" } });

			return (
				<Form {...{ action, form }} submitLabel="Submit">
					<form.AppField name="name">
						{(field) => <field.TextField label="Name" />}
					</form.AppField>
				</Form>
			);
		}

		const { container } = render(<ServerFormErrorForm />);

		submit(container);

		await waitFor(() => {
			expect(screen.getByText("duplicate-entry")).toBeTruthy();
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
