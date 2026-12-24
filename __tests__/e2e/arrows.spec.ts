import { expect, test } from "@playwright/test";

test("Hiding the arrows of saved moves", async ({ page }) => {
    await page.goto("/repertoire/mock-id");
    const arrows = page.locator('svg [class*="prep"]');
    const toggle = page.getByRole("checkbox", {
        name: "Show saved moves and gaps",
    });

    // the test repertoire is empty, and forgets its moves on a reload
    const addMove = async () => {
        await page
            .getByRole("button", { name: "e2 white pawn" })
            .press("Enter");
        await page.getByRole("button", { name: "Move to e4" }).press("Enter");
        // no arrows here, so nothing to hide
        await expect(toggle).toBeHidden();
        await page.getByRole("button", { name: "Previous move" }).click();
    };

    await addMove();
    await expect(arrows).toHaveCount(1);

    await toggle.click();
    await expect(toggle).not.toBeChecked();
    await expect(arrows).toHaveCount(0);

    await page.reload();
    await addMove();
    await expect(toggle).not.toBeChecked();

    await toggle.click();
    await expect(toggle).toBeChecked();
});
