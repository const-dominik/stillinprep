export type Theme = "light" | "dark";

export const THEME_KEY = "theme";

/**
 * Runs before the page is painted, so a chosen theme doesn't flash the other
 * one first. Without a choice, the page follows the device.
 */
export const THEME_SCRIPT = `try {
    const theme = localStorage.getItem("${THEME_KEY}");
    if (theme === "light" || theme === "dark")
        document.documentElement.dataset.theme = theme;
} catch {}`;
