import ThemeButton from "@/components/ui/ThemeButton";
import { THEME_KEY, THEME_SCRIPT } from "@/lib/theme";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";

const setDevice = (isDark: boolean) => {
    window.matchMedia = jest.fn().mockReturnValue({
        matches: isDark,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
    });
};

const root = document.documentElement;

describe("ThemeButton component", () => {
    beforeEach(() => {
        localStorage.clear();
        delete root.dataset.theme;
    });

    it("follows the device until it's used, and again when switched back", () => {
        setDevice(false);
        render(<ThemeButton />);
        expect(root.dataset.theme).toBeUndefined();

        fireEvent.click(
            screen.getByRole("button", { name: "Switch to dark mode" })
        );
        expect(root.dataset.theme).toBe("dark");
        expect(localStorage.getItem(THEME_KEY)).toBe("dark");

        fireEvent.click(
            screen.getByRole("button", { name: "Switch to light mode" })
        );
        expect(root.dataset.theme).toBeUndefined();
        expect(localStorage.getItem(THEME_KEY)).toBeNull();
    });

    it("offers light mode on a dark device", () => {
        setDevice(true);
        render(<ThemeButton />);

        fireEvent.click(
            screen.getByRole("button", { name: "Switch to light mode" })
        );
        expect(root.dataset.theme).toBe("light");
    });

    it("keeps working when storage is blocked", () => {
        setDevice(false);
        const setItem = jest
            .spyOn(Storage.prototype, "setItem")
            .mockImplementation(() => {
                throw new Error("blocked");
            });
        render(<ThemeButton />);

        fireEvent.click(screen.getByRole("button"));
        expect(root.dataset.theme).toBe("dark");
        setItem.mockRestore();
    });

    it("restores a saved choice before the page is painted", () => {
        localStorage.setItem(THEME_KEY, "dark");
        new Function(THEME_SCRIPT)();
        expect(root.dataset.theme).toBe("dark");
    });

    it("ignores a saved value that isn't a theme", () => {
        localStorage.setItem(THEME_KEY, "x");
        new Function(THEME_SCRIPT)();
        expect(root.dataset.theme).toBeUndefined();
    });
});
