import { useCallback, useSyncExternalStore } from "react";

const KEY = "hide-move-arrows";
const CHANGE_EVENT = "move-arrows-change";

// Storage throws when the browser blocks it. The choice then lasts until the
// page is closed.
let isHiddenHere = false;

const getIsShown = () => {
    try {
        return localStorage.getItem(KEY) !== "true";
    } catch {
        return !isHiddenHere;
    }
};

const setIsShown = (isShown: boolean) => {
    isHiddenHere = !isShown;
    try {
        if (isShown) localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, "true");
    } catch {}
    window.dispatchEvent(new Event(CHANGE_EVENT));
};

const subscribe = (onChange: () => void) => {
    // "storage" is for changes made in other tabs
    window.addEventListener("storage", onChange);
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener(CHANGE_EVENT, onChange);
    };
};

/**
 * Whether the board shows the arrows of saved moves and gaps, remembered in
 * this browser. Null on the server, which doesn't know.
 */
export const useMoveArrowsSetting = () => {
    const isShown = useSyncExternalStore<boolean | null>(
        subscribe,
        getIsShown,
        () => null
    );
    const toggle = useCallback(() => setIsShown(!getIsShown()), []);

    return { isShown, toggle };
};
