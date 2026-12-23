import { expect, test } from "@playwright/test";

test("Hiding the arrows of saved moves", async ({ page }) => {
    await page.goto("/repertoire/mock-id");
    const arrows = page.locator('svg [class*="prep"]');
    const toggle = page.getByRole("button", {
        name: "Arrows for saved moves and gaps",
    });

    await page.getByRole("button", { name: "e2 white pawn" }).press("Enter");
    await page.getByRole("button", { name: "Move to e4" }).press("Enter");
    await page.getByRole("button", { name: "Previous move" }).click();
    await expect(arrows).toHaveCount(1);

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(arrows).toHaveCount(0);

    await page.reload();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
});
