import { expect, test } from "@playwright/test";

test("A quick drag drops the piece under the pointer", async ({ page }) => {
    await page.goto("/repertoire/mock-id");
    const pawn = page.getByRole("button", { name: "e2 white pawn" });
    const target = page.locator('[class*="board"]').first();
    // a click that works means that the page is ready
    await expect(async () => {
        await pawn.click();
        await expect(pawn).toHaveAttribute("aria-pressed", "true", {
            timeout: 500,
        });
    }).toPass();
    await pawn.click();
    await expect(pawn).toHaveAttribute("aria-pressed", "false");

    // Playwright's own mouse is too slow for this: one move per frame, and the
    // button goes up right after the last one
    await target.evaluate(async (board) => {
        const { left, top, width, height } = board.getBoundingClientRect();
        const clientX = left + (width * 4.5) / 8;
        const send = (type: string, row: number) => {
            const clientY = top + (height * (row + 0.5)) / 8;
            document.elementFromPoint(clientX, clientY)?.dispatchEvent(
                new PointerEvent(type, {
                    bubbles: true,
                    cancelable: true,
                    isPrimary: true,
                    pointerType: "mouse",
                    clientX,
                    clientY,
                })
            );
        };
        const nextFrame = () =>
            new Promise((resolve) =>
                requestAnimationFrame(() => setTimeout(resolve))
            );

        send("pointerdown", 6);
        await nextFrame();
        send("pointermove", 5);
        await nextFrame();
        send("pointermove", 4);
        send("pointerup", 4);
    });

    await expect(
        page.locator('[class*="move-history"]').getByText("e4", { exact: true })
    ).toBeVisible();
});
