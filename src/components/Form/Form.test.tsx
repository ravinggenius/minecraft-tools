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
import type { ServerAction, ServerFormState } from "@/library/server-action";

import Form from "./Form";

vi.mock("@/i18n/client", () => ({
	useTranslation: () => ({ t: (key: string) => key })
}));

const NAME = z.object({
	name: z.string().min(3, "too-short")
});

const serverState = (
	fields: Record<string, Array<string>>,
	values: unknown = {},
	form?: string | Array<string>
): ServerFormState => ({
	values,
	errors: form ? (Array.isArray(form) ? form : [form]) : [],
	errorMap: {
		onServer: { form, fields }
	}
});

function TestForm({
	action,
	defaultValue
}: {
	action: ServerAction;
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
	container.querySelector("form")!.requestSubmit();
};

afterEach(cleanup);

describe("Form", () => {
	it("shows client validation errors on submit", async () => {
		const action = vi.fn<ServerAction>(async () => undefined);
		const { container } = render(
			<TestForm {...{ action }} defaultValue="" />
		);

		submit(container);

		await waitFor(() => {
			expect(screen.getByText("too-short")).toBeTruthy();
		});
	});

	it("calls the server action even when client validation fails", async () => {
		const action = vi.fn<ServerAction>(async () => undefined);
		const { container } = render(
			<TestForm {...{ action }} defaultValue="" />
		);

		submit(container);

		await waitFor(() => {
			expect(screen.getByText("too-short")).toBeTruthy();
		});

		// The server stays authoritative: client validation reports the
		// problem immediately, but the native action still runs and validates
		// the submitted data again.
		await waitFor(() => {
			expect(action).toHaveBeenCalledTimes(1);
		});
	});

	it("submits the form data to the server action", async () => {
		const action = vi.fn<ServerAction>(async () => undefined);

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

		expect(action.mock.calls[0][1].get("name")).toBe("valid");
	});

	it("renders form-level client errors that do not belong to a field", async () => {
		const action = vi.fn<ServerAction>(async () => undefined);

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
	});

	it("renders nested server errors on the matching field", async () => {
		const action = vi.fn<ServerAction>(async () =>
			serverState(
				{ "platforms[0].id": ["server-error"] },
				{ platforms: [{ id: "" }] }
			)
		);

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

	it("shows a server error only once when a client validator reports it too", async () => {
		const action = vi.fn<ServerAction>(async () =>
			serverState({ name: ["too-short"] }, { name: "" })
		);

		const { container } = render(
			<TestForm {...{ action }} defaultValue="" />
		);

		submit(container);

		await waitFor(() => {
			expect(action).toHaveBeenCalledTimes(1);
			expect(screen.getAllByText("too-short")).toHaveLength(1);
		});
	});

	it("replaces a server error with the current client error", async () => {
		const action = vi.fn<ServerAction>(async () =>
			serverState({ name: ["server-error"] }, { name: "valid" })
		);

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

	it("clears a server error when the field becomes valid", async () => {
		const action = vi.fn<ServerAction>(async () =>
			serverState({ name: ["server-error"] }, { name: "valid" })
		);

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
			target: { value: "another-valid-value" }
		});

		await waitFor(() => {
			expect(screen.queryByText("server-error")).toBeNull();
		});
	});

	it("clears a server error when a field without validators changes", async () => {
		const action = vi.fn<ServerAction>(async () =>
			serverState({ name: ["server-error"] }, { name: "valid" })
		);

		function NoValidatorForm() {
			const form = useAppForm({
				defaultValues: { name: "valid" }
			});

			return (
				<Form {...{ action, form }} submitLabel="Submit">
					<form.AppField name="name">
						{(field) => <field.TextField label="Name" />}
					</form.AppField>
				</Form>
			);
		}

		const { container } = render(<NoValidatorForm />);

		submit(container);

		await waitFor(() => {
			expect(screen.getByText("server-error")).toBeTruthy();
		});

		fireEvent.change(screen.getByLabelText(/Name/), {
			target: { value: "another-valid-value" }
		});

		await waitFor(() => {
			expect(screen.queryByText("server-error")).toBeNull();
		});
	});

	it("clears server errors after a successful submission", async () => {
		const action = vi
			.fn<ServerAction>()
			.mockResolvedValueOnce(
				serverState({ name: ["server-error"] }, { name: "valid" })
			)
			.mockResolvedValueOnce(undefined);

		const { container } = render(
			<TestForm {...{ action }} defaultValue="valid" />
		);

		submit(container);

		await waitFor(() => {
			expect(screen.getByText("server-error")).toBeTruthy();
		});

		submit(container);

		await waitFor(() => {
			expect(action).toHaveBeenCalledTimes(2);
			expect(screen.queryByText("server-error")).toBeNull();
		});
	});

	it("renders form-level server errors", async () => {
		const action = vi.fn<ServerAction>(async () =>
			serverState({}, {}, "duplicate-entry")
		);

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

	it("renders server errors without a form instance", async () => {
		const action = vi.fn<ServerAction>(async () =>
			serverState({ email: ["invalid-token"] }, {}, "resend-failed")
		);

		const { container } = render(
			<Form {...{ action }} submitLabel="Submit" />
		);

		submit(container);

		await waitFor(() => {
			expect(action).toHaveBeenCalledTimes(1);
			expect(screen.getByText("resend-failed")).toBeTruthy();
		});

		expect(screen.getByText("invalid-token")).toBeTruthy();
	});

	it("promotes server errors for unmounted fields to form errors", async () => {
		const action = vi.fn<ServerAction>(async () =>
			serverState({ "account.email": ["email-taken"] }, { name: "valid" })
		);

		function UnmountedErrorForm() {
			const form = useAppForm({ defaultValues: { name: "valid" } });

			return (
				<Form {...{ action, form }} submitLabel="Submit">
					<form.AppField name="name">
						{(field) => <field.TextField label="Name" />}
					</form.AppField>
				</Form>
			);
		}

		const { container } = render(<UnmountedErrorForm />);

		submit(container);

		await waitFor(() => {
			expect(screen.getByText("email-taken")).toBeTruthy();
		});
	});
});
