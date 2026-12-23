import { readQuery, writeQuery } from "@/lib/neo4j";
import type * as Explorer from "@/lib/server/explorer";
import type { Driver } from "neo4j-driver";

// The tests wipe the database, so they never use the app's own settings
process.env.NEO4J_URI = "bolt://localhost:7687";
process.env.NEO4J_USERNAME = "neo4j";
process.env.NEO4J_PASSWORD = "testpassword";
delete process.env.NEO4J_DATABASE;

const DAY = 24 * 60 * 60 * 1000;
const FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -";
const query = (fen = `${FEN} 0 1`, moves = 12) => ({
    db: "players" as const,
    fen,
    moves,
    speeds: "rapid,blitz",
});

const body = {
    opening: null,
    white: 3,
    draws: 0,
    black: 0,
    moves: ["e4", "d4", "c4"].map((san) => ({
        uci: "",
        san,
        white: 1,
        draws: 0,
        black: 0,
        averageRating: 1500,
    })),
};

const lichess = jest.fn();
let explorer: typeof Explorer;

beforeEach(async () => {
    await writeQuery("MATCH (n) DETACH DELETE n");
    lichess.mockReset().mockImplementation(async () => ({
        ok: true,
        status: 200,
        json: async () => body,
    }));
    globalThis.fetch = lichess;
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    // A fresh copy, as the module remembers when Lichess refused a request
    jest.resetModules();
    explorer = await import("@/lib/server/explorer");
});

afterEach(() => jest.restoreAllMocks());

afterAll(async () => {
    const shared = globalThis as { neo4jDriver?: Driver };
    await shared.neo4jDriver?.close();
});

const makeOlder = (days: number) =>
    writeQuery("MATCH (p:ExplorerPosition) SET p.fetchedAt = $time", {
        time: Date.now() - days * DAY,
    });

it("asks Lichess once for the same position", async () => {
    await explorer.getExplorerStats(query());
    const stats = await explorer.getExplorerStats({
        ...query(`${FEN} 7 9`, 2),
        speeds: "blitz,rapid",
    });

    expect(stats.moves.map(({ san }) => san)).toEqual(["e4", "d4"]);
    expect(lichess).toHaveBeenCalledTimes(1);
});

it("sends one request at a time, and shares it between callers", async () => {
    let active = 0;
    let mostActive = 0;
    lichess.mockImplementation(async () => {
        mostActive = Math.max(mostActive, ++active);
        await new Promise((resolve) => setTimeout(resolve, 20));
        active--;
        return { ok: true, status: 200, json: async () => body };
    });

    const black = FEN.replace(" w ", " b ");
    await Promise.all([
        explorer.getExplorerStats(query()),
        explorer.getExplorerStats(query()),
        explorer.getExplorerStats(query(`${black} 0 1`)),
    ]);
    expect(lichess).toHaveBeenCalledTimes(2);
    expect(mostActive).toBe(1);
});

it("refreshes old statistics, or uses them when Lichess fails", async () => {
    await explorer.getExplorerStats(query());
    await makeOlder(31);
    await explorer.getExplorerStats(query());
    expect(lichess).toHaveBeenCalledTimes(2);

    await makeOlder(31);
    lichess.mockResolvedValue({ ok: false, status: 500 });
    const stats = await explorer.getExplorerStats(query());
    expect(stats.moves).toHaveLength(3);
});

it("stops asking for a while after being refused", async () => {
    lichess.mockResolvedValue({ ok: false, status: 429 });
    for (let i = 0; i < 2; i++) {
        await expect(explorer.getExplorerStats(query())).rejects.toBeInstanceOf(
            explorer.RateLimitError
        );
    }
    expect(lichess).toHaveBeenCalledTimes(1);
});

it("deletes statistics nobody has needed for months", async () => {
    await explorer.getExplorerStats(query());
    await explorer.deleteOldStats();
    expect(await readQuery("MATCH (p:ExplorerPosition) RETURN p")).toHaveLength(
        1
    );

    await makeOlder(91);
    await explorer.deleteOldStats();
    expect(await readQuery("MATCH (p:ExplorerPosition) RETURN p")).toHaveLength(
        0
    );
});
