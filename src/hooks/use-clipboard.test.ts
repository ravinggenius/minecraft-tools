import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import useClipboard from "./use-clipboard";

const setClipboard = (clipboard: Pick<Clipboard, "writeText"> | undefined) => {
	Object.defineProperty(navigator, "clipboard", {
		configurable: true,
		value: clipboard
	});
};

afterEach(() => {
	Reflect.deleteProperty(navigator, "clipboard");
	vi.useRealTimers();
});

describe(useClipboard.name, () => {
	it("copies text and announces success", async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		setClipboard({ writeText });

		const { result } = renderHook(() => useClipboard());

		await act(async () => {
			expect(await result.current.copy("var(--color-blue-500)")).toBe(
				true
			);
		});

		expect(writeText).toHaveBeenCalledWith("var(--color-blue-500)");
		expect(result.current.status).toBe("copied");
	});

	it("announces a failed clipboard write", async () => {
		const writeText = vi
			.fn()
			.mockRejectedValue(new Error("Clipboard denied"));
		setClipboard({ writeText });

		const { result } = renderHook(() => useClipboard());

		await act(async () => {
			expect(await result.current.copy("var(--color-red-500)")).toBe(
				false
			);
		});

		expect(result.current.status).toBe("failed");
	});

	it("fails when the clipboard is unavailable", async () => {
		setClipboard(undefined);

		const { result } = renderHook(() => useClipboard());

		await act(async () => {
			expect(await result.current.copy("var(--color-green-500)")).toBe(
				false
			);
		});

		expect(result.current.status).toBe("failed");
	});

	it("clears the announcement after a delay", async () => {
		vi.useFakeTimers();

		const writeText = vi.fn().mockResolvedValue(undefined);
		setClipboard({ writeText });

		const { result } = renderHook(() => useClipboard());

		await act(async () => {
			await result.current.copy("var(--color-yellow-500)");
		});

		expect(result.current.status).toBe("copied");

		act(() => {
			vi.runAllTimers();
		});

		expect(result.current.status).toBe("idle");
	});
});
