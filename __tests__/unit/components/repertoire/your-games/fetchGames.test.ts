import {
    fetchGames,
    PlayerNotFoundError,
    TooManyRequestsError,
} from "@/components/repertoire/your-games/logic/fetchGames";

const { signal } = new AbortController();
type Query = Parameters<typeof fetchGames>[0];
const query: Query = { site: "lichess", username: "Dana", speed: "all" };

const mockFetch = (respond: (url: string) => object) => {
    const mock = jest.fn(async (url: string) => respond(url));
    globalThis.fetch = mock as unknown as typeof fetch;
    return mock;
};

const load = (changes: Partial<Query> = {}) =>
    fetchGames({ ...query, ...changes }, signal, () => {});

const lichessGame = (id: string, changes: object = {}) =>
    JSON.stringify({
        id,
        variant: "standard",
        createdAt: 1000,
        players: {
            white: { user: { id: "dana", name: "Dana" }, rating: 1500 },
            black: { user: { id: "erin", name: "Erin" }, rating: 1500 },
        },
        winner: "white",
        moves: "e4 e5",
        ...changes,
    });

/** A response body that arrives in pieces of a few bytes. */
const streamed = (text: string) => {
    const bytes = new TextEncoder().encode(text);
    let position = 0;
    return {
        getReader: () => ({
            read: async () => {
                if (position >= bytes.length) return { done: true };
                const value = bytes.slice(position, position + 50);
                position += 50;
                return { done: false, value };
            },
        }),
    };
};

describe("Lichess", () => {
    it("reads games as they arrive", async () => {
        const mock = mockFetch(() => ({
            ok: true,
            status: 200,
            body: streamed(
                [
                    lichessGame("a"),
                    lichessGame("b", {
                        players: {
                            white: {},
                            black: { user: { id: "dana", name: "Dana" } },
                        },
                    }),
                    lichessGame("c", { winner: undefined }),
                    lichessGame("d", { variant: "fromPosition" }),
                    lichessGame("e", { moves: "" }),
                ].join("\n")
            ),
        }));

        expect(await load({ speed: "rapid" })).toEqual([
            { color: "white", points: 1, moves: ["e4", "e5"] },
            expect.objectContaining({ color: "black", points: 0 }),
            expect.objectContaining({ points: 0.5 }),
        ]);

        const url = new URL(mock.mock.calls[0][0]);
        expect(url.pathname).toBe("/api/games/user/Dana");
        expect(url.searchParams.get("perfType")).toBe(
            "rapid,classical,correspondence"
        );
    });

    it("leaves out everything after move 15", async () => {
        const moves = "Nf3 Nf6 Ng1 Ng8 ".repeat(10).trim();
        mockFetch(() => ({
            ok: true,
            status: 200,
            body: streamed(lichessGame("a", { moves })),
        }));
        const [game] = await load();
        expect(game.moves).toHaveLength(30);
    });

    it("explains why it failed", async () => {
        mockFetch(() => ({ ok: false, status: 404 }));
        await expect(load()).rejects.toThrow(PlayerNotFoundError);
        mockFetch(() => ({ ok: false, status: 429 }));
        await expect(load()).rejects.toThrow(TooManyRequestsError);
    });
});

describe("Chess.com", () => {
    const api = "https://api.chess.com/pub/player/dana/games";

    const chesscomGame = (id: number, changes: object = {}) => ({
        url: `https://www.chess.com/game/live/${id}`,
        pgn: '[White "Dana"]\n\n1. d4 {[%clk 0:03:00]} 1... d5 0-1',
        rated: true,
        rules: "chess",
        time_class: "blitz",
        end_time: id,
        white: { username: "Dana", result: "resigned" },
        black: { username: "erin", result: "win" },
        ...changes,
    });

    it("reads months from the latest one", async () => {
        const months: Record<string, object[]> = {
            [`${api}/2026/11`]: [chesscomGame(1)],
            [`${api}/2026/12`]: [
                chesscomGame(2, {
                    white: { username: "Dana", result: "agreed" },
                    black: { username: "erin", result: "agreed" },
                }),
                chesscomGame(3, { rules: "chess960" }),
                chesscomGame(4, { rated: false }),
                chesscomGame(5, { time_class: "bullet" }),
                chesscomGame(6, { pgn: '[SetUp "1"]\n[FEN "x"]\n\n1. d4' }),
                chesscomGame(7, {
                    white: { username: "erin", result: "timeout" },
                    black: { username: "Dana", result: "win" },
                }),
            ],
        };
        const mock = mockFetch((url) => ({
            ok: true,
            status: 200,
            json: async () =>
                url.endsWith("archives")
                    ? { archives: Object.keys(months) }
                    : { games: months[url] },
        }));

        const games = await load({ site: "chesscom", speed: "blitz" });
        expect(games.map(({ color, points }) => [color, points])).toEqual([
            ["black", 1],
            ["white", 0.5],
            ["white", 0],
        ]);
        expect(games[0]).toMatchObject({ moves: ["d4", "d5"] });
        expect(mock.mock.calls.map(([url]) => url)).toEqual([
            `${api}/archives`,
            `${api}/2026/12`,
            `${api}/2026/11`,
        ]);
    });

    it("tries again when a response can't be read", async () => {
        jest.useFakeTimers();
        let failures = 2;
        const mock = mockFetch(() => {
            if (failures-- > 0) throw new TypeError("Failed to fetch");
            return {
                ok: true,
                status: 200,
                json: async () => ({ archives: [] }),
            };
        });

        const games = load({ site: "chesscom" });
        await jest.advanceTimersByTimeAsync(5000);
        expect(await games).toEqual([]);
        expect(mock).toHaveBeenCalledTimes(3);
        jest.useRealTimers();
    });
});
