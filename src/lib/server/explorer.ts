import "server-only";

import { z } from "zod";
import { readQuery, writeQuery } from "../neo4j";
import { ExplorerQuerySchema, LichessMovePopularityResponse } from "../schema";
import { getPositionKey } from "../utils";

type ExplorerQuery = z.infer<typeof ExplorerQuerySchema>;
type ExplorerStats = z.infer<typeof LichessMovePopularityResponse>;

const LICHESS_EXPLORER = "https://explorer.lichess.ovh";
const DAY = 24 * 60 * 60 * 1000;
const MAX_AGE = 30 * DAY;
const DELETE_AFTER = 90 * DAY;

// Always the same number, so every part of the app shares the saved results
export const MAX_EXPLORER_MOVES = 12;

// Lichess asks to wait a full minute after it refuses a request
const COOLDOWN = 60_000;

export class RateLimitError extends Error {}

let blockedUntil = 0;
let lastRequest: Promise<unknown> = Promise.resolve();
const pending = new Map<string, Promise<ExplorerStats>>();

const sortList = (list: string) => list.split(",").toSorted().join(",");

const getParams = ({ db, fen, speeds, ratings }: ExplorerQuery) => {
    const params = new URLSearchParams({
        // The move counters don't change the statistics
        fen: `${getPositionKey(fen)} 0 1`,
        moves: String(MAX_EXPLORER_MOVES),
        topGames: "0",
    });

    if (db === "players") {
        params.set("variant", "standard");
        params.set("recentGames", "0");
        if (speeds) params.set("speeds", sortList(speeds));
        if (ratings) params.set("ratings", sortList(ratings));
    }

    return params;
};

const askLichess = async (path: string): Promise<ExplorerStats> => {
    if (Date.now() < blockedUntil) throw new RateLimitError();

    const token = process.env.LICHESS_TOKEN;
    const response = await fetch(`${LICHESS_EXPLORER}/${path}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
    });

    if (response.status === 429) {
        blockedUntil = Date.now() + COOLDOWN;
        throw new RateLimitError();
    }
    if (!response.ok) throw new Error(`Lichess returned ${response.status}`);

    const { opening, white, draws, black, moves } =
        LichessMovePopularityResponse.parse(await response.json());

    return {
        opening,
        white,
        draws,
        black,
        moves: moves.map(({ uci, san, white, draws, black }) => ({
            uci,
            san,
            white,
            draws,
            black,
        })),
    };
};

/** Lichess allows one request at a time, so the others wait for their turn. */
const askLichessInTurn = (path: string) => {
    const request = lastRequest.then(() => askLichess(path));
    lastRequest = request.catch(() => undefined);
    return request;
};

// The app works without saved results, so database problems are only logged
const findSaved = async (key: string) => {
    try {
        const [saved] = await readQuery<{ stats: string; fetchedAt: number }>(
            `MATCH (p:ExplorerPosition { key: $key })
            RETURN p.stats AS stats, p.fetchedAt AS fetchedAt
            LIMIT 1`,
            { key }
        );
        if (!saved) return null;

        const stats = LichessMovePopularityResponse.parse(
            JSON.parse(saved.stats)
        );
        return { stats, isFresh: Date.now() - saved.fetchedAt < MAX_AGE };
    } catch (e) {
        console.error("Reading saved statistics failed:", e);
        return null;
    }
};

const save = async (key: string, stats: ExplorerStats) => {
    try {
        await writeQuery(
            `MERGE (p:ExplorerPosition { key: $key })
            SET p.stats = $stats, p.fetchedAt = $now`,
            { key, stats: JSON.stringify(stats), now: Date.now() }
        );
    } catch (e) {
        console.error("Saving statistics failed:", e);
    }
};

const loadStats = async (path: string): Promise<ExplorerStats> => {
    const saved = await findSaved(path);
    if (saved?.isFresh) return saved.stats;

    try {
        const stats = await askLichessInTurn(path);
        await save(path, stats);
        return stats;
    } catch (e) {
        // Old statistics are better than none
        if (saved) return saved.stats;
        throw e;
    }
};

/** Opening statistics for a position, saved in the database for a month. */
export const getExplorerStats = async (
    query: ExplorerQuery
): Promise<ExplorerStats> => {
    const path = `${query.db === "masters" ? "masters" : "lichess"}?${getParams(query)}`;

    let request = pending.get(path);
    if (!request) {
        request = loadStats(path).finally(() => pending.delete(path));
        pending.set(path, request);
    }

    const stats = await request;
    return { ...stats, moves: stats.moves.slice(0, query.moves) };
};

/** Keeps positions nobody looks at anymore from filling up the database. */
export const deleteOldStats = () =>
    writeQuery(
        `MATCH (p:ExplorerPosition) WHERE p.fetchedAt < $before
        WITH p LIMIT 10000
        DELETE p`,
        { before: Date.now() - DELETE_AFTER }
    );
