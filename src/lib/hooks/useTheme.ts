import { Theme, THEME_KEY } from "@/lib/theme";
import { useCallback, useSyncExternalStore } from "react";

const CHANGE_EVENT = "theme-change";

const getDeviceQuery = () => window.matchMedia("(prefers-color-scheme: dark)");

const getDeviceTheme = (): Theme =>
    getDeviceQuery().matches ? "dark" : "light";

// The page itself holds the choice, so it works when storage is blocked too
const getTheme = (): Theme => {
    const { theme } = document.documentElement.dataset;
    return theme === "light" || theme === "dark" ? theme : getDeviceTheme();
};

const applyTheme = (theme: string | null) => {
    const { dataset } = document.documentElement;
    if (theme === "light" || theme === "dark") dataset.theme = theme;
    else delete dataset.theme;
    window.dispatchEvent(new Event(CHANGE_EVENT));
};

const chooseTheme = (theme: Theme) => {
    // Choosing what the device already uses means following it again
    const choice = theme === getDeviceTheme() ? null : theme;
    try {
        if (choice) localStorage.setItem(THEME_KEY, choice);
        else localStorage.removeItem(THEME_KEY);
    } catch {}
    applyTheme(choice);
};

// A choice made in another tab. The key is null when storage was cleared.
const handleStorage = ({ key, newValue }: StorageEvent) => {
    if (key === THEME_KEY || key === null) applyTheme(newValue);
};

const subscribe = (onChange: () => void) => {
    const deviceQuery = getDeviceQuery();
    window.addEventListener("storage", handleStorage);
    window.addEventListener(CHANGE_EVENT, onChange);
    deviceQuery.addEventListener("change", onChange);
    return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(CHANGE_EVENT, onChange);
        deviceQuery.removeEventListener("change", onChange);
    };
};

/** The theme on screen. Null on the server, which doesn't know. */
export const useTheme = () => {
    const theme = useSyncExternalStore<Theme | null>(
        subscribe,
        getTheme,
        () => null
    );
    const toggle = useCallback(
        () => chooseTheme(getTheme() === "dark" ? "light" : "dark"),
        []
    );

    return { theme, toggle };
};
