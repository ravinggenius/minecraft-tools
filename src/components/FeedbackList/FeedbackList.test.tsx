import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import FeedbackList from "./FeedbackList";

afterEach(cleanup);

describe("FeedbackList", () => {
	it("renders prepared feedback messages", () => {
		render(
			<FeedbackList
				feedback={[
					{
						message:
							"Too many attempts. Please wait and try again.",
						type: "negative"
					}
				]}
			/>
		);

		expect(
			screen.getByText("Too many attempts. Please wait and try again.")
		).toBeTruthy();
	});

	it("renders nothing when there is no feedback", () => {
		const { container } = render(<FeedbackList feedback={[]} />);

		expect(container.querySelector("ol")).toBeNull();
	});
});
