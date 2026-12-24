import { devices, expect, Page, test } from "@playwright/test";

const drawn = (page: Page) =>
    page.locator('svg [class*="drawn"]').evaluateAll((shapes) => shapes.length);

const drag = async (
    page: Page,
    from: [number, number],
    to: [number, number],
    button: "left" | "right"
) => {
    const board = (await page
        .locator('[class*="board"]')
        .first()
        .boundingBox())!;
    const center = ([y, x]: [number, number]) =>
        [
            board.x + ((x + 0.5) * board.width) / 8,
            board.y + ((y + 0.5) * board.height) / 8,
        ] as const;

    await page.mouse.move(...center(from));
    await page.mouse.down({ button });
    await page.mouse.move(...center(to), { steps: 5 });
    await page.mouse.up({ button });
};

test("Drawing arrows on the board", async ({ page }) => {
    await page.goto("/repertoire/mock-id");
    const pawn = page.getByRole("button", { name: "e2 white pawn" });
    await expect(pawn).toBeVisible();

    await test.step("There is no Draw button where there is a mouse", async () => {
        await expect(
            page.getByRole("button", { name: "Draw", exact: true })
        ).toBeHidden();
    });

    await test.step("The right button draws, and doesn't touch pieces", async () => {
        await drag(page, [6, 4], [4, 4], "right");
        await expect.poll(() => drawn(page)).toBe(1);
        await expect(pawn).toHaveAttribute("aria-pressed", "false");

        await drag(page, [4, 3], [4, 3], "right");
        await expect.poll(() => drawn(page)).toBe(2);
    });

    await test.step("Drawing the same arrow again erases it", async () => {
        await drag(page, [6, 4], [4, 4], "right");
        await expect.poll(() => drawn(page)).toBe(1);
    });

    await test.step("Drawings belong to their position", async () => {
        await drag(page, [6, 4], [4, 4], "left");
        await expect(pawn).toBeHidden();
        await expect.poll(() => drawn(page)).toBe(0);

        // the drag and drop library ignores clicks for 50ms after a drop
        await page.waitForTimeout(150);
        await page.getByRole("button", { name: "Previous move" }).click();
        await expect.poll(() => drawn(page)).toBe(1);
        await page.getByRole("button", { name: "Clear drawing" }).click();
        await expect.poll(() => drawn(page)).toBe(0);
    });
});

test.describe("On a touch screen", () => {
    const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } =
        devices["Pixel 7"];
    test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });
    test.skip(
        ({ browserName }) => browserName === "firefox",
        "Playwright can't emulate a phone in Firefox"
    );

    test("The Draw button turns drawing on and off", async ({ page }) => {
        await page.goto("/repertoire/mock-id");
        const pawn = page.getByRole("button", { name: "e2 white pawn" });
        const drawMode = page.getByRole("button", {
            name: "Draw",
            exact: true,
        });

        await drawMode.click();
        await drag(page, [6, 4], [4, 4], "left");
        await expect.poll(() => drawn(page)).toBe(1);
        await expect(pawn).toBeVisible();

        await drawMode.click();
        await drag(page, [6, 4], [4, 4], "left");
        await expect(pawn).toBeHidden();
    });
});
