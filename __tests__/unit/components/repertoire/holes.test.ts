import { getRepertoireFeedback } from "@/components/repertoire/analysis/logic";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { playUciLine, playUciMove } from "@/components/utils/uci";
import { getPositionKey } from "@/lib/chess";

type Replies = Record<string, number>;

const buildRepertoire = (...lines: string[]) => {
    const root = new MovesTreeNode();
    for (const line of lines) {
        let node = root;
        for (const uci of line.split(" ")) node = playUciMove(node, uci)!.node;
    }
    return root;
};

const keyOf = (line: string) =>
    getPositionKey(playUciLine(line ? line.split(" ") : [])!.getFEN());

const respondWith = (getReplies: (key: string) => Replies | null) => {
    const fetchMock = jest.fn(async (url: string) => {
        const fen = new URLSearchParams(url.split("?")[1]).get("fen")!;
        const replies = getReplies(getPositionKey(fen));
        if (!replies) return { ok: false, status: 429 };

        const moves = Object.entries(replies).map(([san, white]) => ({
            uci: "",
            san,
            white,
            draws: 0,
            black: 0,
        }));
        const white = moves.reduce((sum, move) => sum + move.white, 0);
        return {
            ok: true,
            json: async () => ({
                opening: null,
                white,
                draws: 0,
                black: 0,
                moves,
            }),
        };
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    return fetchMock;
};

/** Replies by line. Positions that aren't listed have no games. */
const mockExplorer = (positions: Record<string, Replies>) => {
    const byKey = new Map(
        Object.entries(positions).map(([line, replies]) => [
            keyOf(line),
            replies,
        ])
    );
    return respondWith((key) => byKey.get(key) ?? {});
};

const summary = ({
    lines,
}: Awaited<ReturnType<typeof getRepertoireFeedback>>) =>
    lines.map(({ move, odds }) => [move, odds]);

describe("getRepertoireFeedback", () => {
    it("ignores how popular the user's own moves are", async () => {
        const root = buildRepertoire("e2e4 g8f6");
        mockExplorer({
            "": { e4: 100_000 },
            "e2e4 g8f6": { e5: 25, Nc3: 25 },
        });

        const feedback = await getRepertoireFeedback("black", root, {});
        expect(summary(feedback)).toEqual([
            ["e5", "1 in 2"],
            ["Nc3", "1 in 2"],
        ]);
        expect(feedback.isComplete).toBe(true);
    });

    it("multiplies the chances of the opponent's moves", async () => {
        const root = buildRepertoire("e2e4 e7e5 g1f3 b8c6", "d2d4 d7d5");
        mockExplorer({
            "": { e4: 50, d4: 50 },
            "e2e4 e7e5": { Nf3: 50, f4: 50 },
            "e2e4 e7e5 g1f3 b8c6": { Bb5: 50, Bc4: 50 },
        });

        expect(summary(await getRepertoireFeedback("black", root, {}))).toEqual(
            [
                ["f4", "1 in 4"],
                ["Bb5", "1 in 8"],
                ["Bc4", "1 in 8"],
            ]
        );
    });

    it("starts from the user's own moves when they are to move", async () => {
        const root = buildRepertoire("e2e4", "d2d4");
        mockExplorer({ e2e4: { e5: 100 }, d2d4: { d5: 100 } });

        const { lines } = await getRepertoireFeedback("white", root, {});
        expect(lines.map(({ line }) => line)).toEqual(["1.e4 e5", "1.d4 d5"]);
    });

    it("checks a position once, whatever the order of moves", async () => {
        const root = buildRepertoire(
            "d2d4 d7d5 c2c4 e7e6",
            "c2c4 e7e6 d2d4 d7d5"
        );
        const fetchMock = mockExplorer({
            "": { d4: 50, c4: 50 },
            "d2d4 d7d5": { c4: 100 },
            "c2c4 e7e6": { d4: 100 },
        });

        await getRepertoireFeedback("black", root, {});
        expect(fetchMock).toHaveBeenCalledTimes(4);
    });

    it("finds answers saved under a different order of moves", async () => {
        // 1.c4 e6 2.d4 leads to 1.d4 e6 2.c4, which has an answer
        const root = buildRepertoire("d2d4 e7e6 c2c4 d7d5", "c2c4 e7e6");
        mockExplorer({ "": { c4: 100 }, "c2c4 e7e6": { d4: 100 } });

        const feedback = await getRepertoireFeedback("black", root, {});
        expect(feedback.lines).toEqual([]);
        expect(root.children).toHaveLength(2);
        expect(root.children[1].children[0].children).toHaveLength(0);
    });

    it("understands castling and keeps the move ready to play", async () => {
        const line = "e2e4 e7e5 g1f3 g8f6 f1e2 f8e7";
        const root = buildRepertoire(`${line} e1g1 e8g8`);
        let node = root;
        while (node.getFEN() !== playUciLine(line.split(" "))!.getFEN()) {
            node = node.children[0];
        }

        mockExplorer({ [line]: { "O-O": 60, Nxe5: 40 } });
        expect(summary(await getRepertoireFeedback("black", node, {}))).toEqual(
            [["Nxe5", "1 in 3"]]
        );

        node.children = [];
        const { lines } = await getRepertoireFeedback("black", node, {});
        expect(lines[0]).toMatchObject({ move: "O-O", fromNode: node });
    });

    it("skips replies rarer than 1 in 1000 games", async () => {
        const root = buildRepertoire("e2e4 e7e5");
        mockExplorer({ "": { e4: 99_950, a3: 50 } });

        const feedback = await getRepertoireFeedback("black", root, {});
        expect(feedback).toMatchObject({ lines: [], isComplete: true });
    });

    it("stops once the rest can't make it to the list", async () => {
        const first = "a3 a4 b3 b4 c3 c4 d3 d4 e3 f3".split(" ");
        const root = buildRepertoire("e2e4 e7e5");
        const fetchMock = mockExplorer({
            "": { ...Object.fromEntries(first.map((m) => [m, 10])), e4: 5 },
        });

        const feedback = await getRepertoireFeedback("black", root, {});
        expect(feedback.lines).toHaveLength(10);
        expect(feedback.isComplete).toBe(true);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("says when there were too many positions to check", async () => {
        const files = "abcdefgh";
        const root = new MovesTreeNode();
        // 1.a3 a6, 1.a3 b6, ... gives 64 positions with White to move
        for (const white of files) {
            const reply = playUciMove(root, `${white}2${white}3`)!.node;
            for (const black of files) {
                playUciMove(reply, `${black}7${black}6`);
            }
        }
        const start = keyOf("");
        const replies = Object.fromEntries(
            [...files].map((file) => [`${file}3`, 10])
        );

        const fetchMock = respondWith((key) => (key === start ? replies : {}));
        const feedback = await getRepertoireFeedback("black", root, {});
        expect(fetchMock).toHaveBeenCalledTimes(60);
        expect(feedback).toMatchObject({
            lines: [],
            checkedPositions: 60,
            isComplete: false,
        });
    });

    it("keeps partial results when Lichess refuses requests", async () => {
        const root = buildRepertoire("e2e4 e7e5");
        const start = keyOf("");
        respondWith((key) => (key === start ? { e4: 50, d4: 50 } : null));

        const feedback = await getRepertoireFeedback("black", root, {});
        expect(summary(feedback)).toEqual([["d4", "1 in 2"]]);
        expect(feedback.isComplete).toBe(false);

        respondWith(() => null);
        await expect(
            getRepertoireFeedback("black", root, {})
        ).rejects.toThrow();
    });
});
