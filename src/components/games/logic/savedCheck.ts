import { useSyncExternalStore } from "react";
import { z } from "zod";
import { GameCheck, Site, sites, Speed, speeds } from "./types";

const KEY = "games-check";
const CHANGE_EVENT = "games-check-change";

const SavedCheck = z.object({
    query: z.object({
        site: z.enum(Object.keys(sites) as Site[]),
        username: z.string(),
        speed: z.enum(Object.keys(speeds) as Speed[]),
    }),
    checkedAt: z.number(),
    games: z.array(
        z.object({
            url: z.string().startsWith("https://"),
            color: z.enum(["white", "black"]),
            opponent: z.string(),
            points: z.union([z.literal(0), z.literal(0.5), z.literal(1)]),
            playedAt: z.number(),
            moves: z.array(z.string()),
        })
    ),
});

// Used when the browser blocks storage, or when it's full. The games are then
// forgotten when the page is closed.
let unsaved: string | null = null;

const read = () => {
    try {
        return unsaved ?? localStorage.getItem(KEY);
    } catch {
        return unsaved;
    }
};

// The same object for as long as the saved text is the same, because React
// compares it, and work done for a list of games is remembered by that list
let latest: { text: string | null; check: GameCheck | null } = {
    text: null,
    check: null,
};

const getCheck = () => {
    const text = read();
    if (text !== latest.text) {
        let check: GameCheck | null = null;
        try {
            check = SavedCheck.parse(JSON.parse(text ?? ""));
        } catch {}
        latest = { text, check };
    }
    return latest.check;
};

export const saveCheck = (check: GameCheck) => {
    const text = JSON.stringify(check);
    unsaved = null;
    try {
        localStorage.setItem(KEY, text);
    } catch {
        unsaved = text;
    }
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

/** The games checked last in this browser. They're never sent to the server. */
export const useSavedCheck = () =>
    useSyncExternalStore(subscribe, getCheck, () => null);
