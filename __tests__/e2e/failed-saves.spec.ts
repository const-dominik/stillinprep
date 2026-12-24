import { expect, test } from "@playwright/test";

test("Says when a move or a deletion wasn't saved", async ({ page }) => {
    // Set up once, before Stockfish starts: Chromium can hang when routes
    // change while its workers run
    let isOffline = false;
    await page.route(
        (url) => url.pathname.startsWith("/repertoire/"),
        (route) =>
            isOffline && route.request().method() === "POST"
                ? route.abort()
                : route.continue()
    );

    await page.goto("/repertoire/mock-id");
    const pawn = page.getByRole("button", { name: "e2 white pawn" });
    await expect(pawn).toBeVisible();
    const error = page.getByText(/wasn't (saved|deleted)/);

    await test.step("A move that wasn't saved can be saved again", async () => {
        isOffline = true;
        await pawn.click();
        await page.getByRole("button", { name: "Move to e4" }).click();
        await expect(error).toHaveText(/^e4 wasn't saved/);

        isOffline = false;
        await page
            .getByRole("alert")
            .filter({ has: error })
            .getByRole("button", { name: "Try again" })
            .click();
        await expect(error).toBeHidden();
    });

    await test.step("A move that wasn't deleted comes back", async () => {
        isOffline = true;
        await page.getByRole("button", { name: "Delete e4" }).click();
        await page.getByRole("button", { name: "Delete moves" }).click();
        await expect(error).toHaveText(/^e4 wasn't deleted/);

        await expect(
            page.getByRole("button", { name: "Delete e4" })
        ).toBeVisible();
    });
});
