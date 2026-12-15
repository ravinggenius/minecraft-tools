import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import SearchForm from "./SearchForm";
import { SEARCH_QUERY } from "./SearchForm.schema";

vi.mock("@/i18n/client", () => ({
	useTranslation: () => ({ t: (key: string) => key })
}));

vi.mock("next/navigation", () => ({
	usePathname: () => "/en-US/command/releases"
}));

vi.mock("next/form", () => ({
	default: ({
		action: _action,
		children,
		...props
	}: React.ComponentProps<"form"> & { action: unknown }) => (
		<form {...props}>{children}</form>
	)
}));

const parseQuery = (
	options: { q?: string; v?: "list" | "table"; e?: boolean } = {}
) => SEARCH_QUERY(["item"], [], () => ({})).parse(options);

const queryInput = () =>
	screen.getByLabelText(/query\.label/) as HTMLInputElement;
const viewSelect = () =>
	screen.getByLabelText(/view\.label/) as HTMLSelectElement;
const expandCheckbox = () =>
	screen.getByLabelText(/expand\.label/) as HTMLInputElement;

afterEach(cleanup);

describe("SearchForm", () => {
	it("shows the query values from the URL", () => {
		render(<SearchForm query={parseQuery({ q: "apple", v: "table" })} />);

		expect(queryInput().value).toEqual("apple");
		expect(viewSelect().value).toEqual("table");
		expect(expandCheckbox().checked).toBe(false);
	});

	it("resets the fields when the query changes", () => {
		const { rerender } = render(
			<SearchForm query={parseQuery({ q: "apple", v: "list" })} />
		);

		fireEvent.change(queryInput(), { target: { value: "edited" } });

		rerender(
			<SearchForm
				query={parseQuery({ q: "diamond", v: "table", e: true })}
			/>
		);

		expect(queryInput().value).toEqual("diamond");
		expect(viewSelect().value).toEqual("table");
		expect(expandCheckbox().checked).toBe(true);
	});
});
