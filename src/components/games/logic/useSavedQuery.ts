import { useMemo, useSyncExternalStore } from "react";
import { z } from "zod";
import { GamesQuery, sites, Speed, speeds } from "./types";

const KEY = "games-query";

const SavedQuery = z.object({
    site: z.enum(Object.keys(sites) as (keyof typeof sites)[]),
    username: z.string(),
    speed: z.enum(Object.keys(speeds) as Speed[]),
});

const defaultQuery: GamesQuery = {
    site: "lichess",
    username: "",
    speed: "all",
};

const parseQuery = (saved: string | null): GamesQuery => {
    try {
        return SavedQuery.parse(JSON.parse(saved ?? ""));
    } catch {
        return defaultQuery;
    }
};

// Storage throws when the browser blocks it
const read = () => {
    try {
        return localStorage.getItem(KEY);
    } catch {
        return null;
    }
};

export const saveQuery = (query: GamesQuery) => {
    try {
        localStorage.setItem(KEY, JSON.stringify(query));
    } catch {}
};

const subscribe = () => () => {};

/** What was checked last in this browser, to fill in the form. */
export const useSavedQuery = () => {
    const saved = useSyncExternalStore(subscribe, read, () => null);
    return useMemo(() => parseQuery(saved), [saved]);
};
