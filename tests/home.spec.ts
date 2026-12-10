import { expect, test } from "@playwright/test";

test.describe("the home page", () => {
	test("the environment", async ({ page }) => {
		await expect(process.env.NODE_ENV).toEqual("test");
	});

	test("has site title", async ({ page }) => {
		await page.goto("/");

		await expect(page).toHaveTitle(/minecraft tools/i);
	});

	test("has main menu", async ({ page }) => {
		await page.goto("/");

		await expect(page.getByLabel("open table of contents")).toBeVisible();
	});

	test("main menu toggles", async ({ page }) => {
		await page.goto("/");

		await expect(page.getByText("Sign Up")).not.toBeVisible();

		await page.getByLabel("open table of contents").click();

		await expect(page.getByText("Sign Up")).toBeVisible();

		await page.getByLabel("close table of contents").click();

		await expect(page.getByText("Sign Up")).not.toBeVisible();
	});

	test("main menu opens from the keyboard and returns focus", async ({
		page
	}) => {
		await page.goto("/");

		const trigger = page.getByLabel("open table of contents");

		await trigger.focus();
		await expect(trigger).toBeFocused();

		await page.keyboard.press("Enter");

		await expect(
			page.getByRole("dialog", { name: "Table of contents" })
		).toBeVisible();
		await expect(page.getByLabel("close table of contents")).toBeFocused();

		await page.keyboard.press("Escape");

		await expect(page.locator("#site-menu")).not.toBeVisible();
		await expect(trigger).toBeFocused();
	});

	test("main menu shows nested navigation", async ({ page }) => {
		await page.goto("/");
		await page.getByLabel("open table of contents").click();

		const menu = page.getByRole("dialog", { name: "Table of contents" });

		await expect(
			menu.getByRole("link", { name: "Compendium" })
		).toBeVisible();
		await expect(menu.getByRole("link", { name: "Trades" })).toBeVisible();
		await expect(menu.getByRole("link", { name: "Legacy" })).toBeVisible();
		await expect(menu.getByRole("button", { name: /submenu/ })).toHaveCount(
			0
		);
	});

	test("menu trigger and close control share a position", async ({
		page
	}) => {
		await page.goto("/");

		const trigger = page.getByLabel("open table of contents");
		const triggerBox = await trigger.boundingBox();

		expect(triggerBox).not.toBeNull();

		await trigger.click();

		const closeBox = await page
			.getByLabel("close table of contents")
			.boundingBox();

		expect(closeBox).not.toBeNull();
		expect(Math.abs(closeBox!.x - triggerBox!.x)).toBeLessThanOrEqual(1);
		expect(Math.abs(closeBox!.y - triggerBox!.y)).toBeLessThanOrEqual(1);
	});

	test("main menu closes after navigating", async ({ page }) => {
		await page.goto("/");
		await page.getByLabel("open table of contents").click();

		await page
			.getByRole("dialog", { name: "Table of contents" })
			.getByRole("link", { name: "About" })
			.click();

		await expect(page).toHaveURL(/\/about$/);
		await expect(page.locator("#site-menu")).not.toBeVisible();
	});
});
