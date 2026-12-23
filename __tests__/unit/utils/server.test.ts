import { getFeedbackLines } from "@/components/repertoire/analysis/logic";
import { playUciLine, playUciMove } from "@/components/utils/uci";
import {
    ExplorerQuerySchema,
    RegisterSchema,
    RepertoireFieldArgs,
} from "@/lib/schema";
import { reviewPuzzle } from "@/lib/spacedRepetition";

describe("reviewPuzzle", () => {
    const now = new Date("2026-01-01T00:00:00Z");

    it("spaces out correct answers and starts over after mistakes", () => {
        const first = reviewPuzzle(undefined, 0, now);
        const second = reviewPuzzle(first, 0, now);
        const third = reviewPuzzle(second, 0, now);
        expect([first, second, third].map((p) => p.interval)).toEqual([
            1, 6, 16,
        ]);
        expect(reviewPuzzle(third, 4, now)).toMatchObject({
            interval: 1,
            repetition: 0,
        });
    });
});

describe("schemas", () => {
    it("enforces the password rules", () => {
        const data = (password: string) => ({
            nickname: "dana",
            email: " Dana@Example.com ",
            password,
            confirmPassword: password,
        });
        expect(RegisterSchema.safeParse(data("onlylowercase")).success).toBe(
            false
        );
        expect(RegisterSchema.parse(data("Str0ng!pass")).email).toBe(
            "dana@example.com"
        );
    });

    it("accepts FENs from the app and nothing else", () => {
        const query = (fen: string) => ({ db: "players", moves: "6", fen });
        const fen = playUciLine(["e2e4", "a7a6", "e4e5", "d7d5"])!.getFEN();
        expect(fen).toContain(" d6 ");
        expect(ExplorerQuerySchema.safeParse(query(fen)).success).toBe(true);
        expect(ExplorerQuerySchema.safeParse(query("x&y=1")).success).toBe(
            false
        );
    });

    it("only allows known repertoire fields", () => {
        expect(
            RepertoireFieldArgs.safeParse({
                id: "1",
                field: "name",
                value: "x",
            }).success
        ).toBe(false);
    });
});

describe("getFeedbackLines", () => {
    const mockExplorer = (responses: object[]) => {
        const fetchMock = jest.fn();
        for (const body of responses) {
            fetchMock.mockResolvedValueOnce({ ok: true, json: () => body });
        }
        fetchMock.mockResolvedValue({ ok: false, status: 429 });
        globalThis.fetch = fetchMock;
        return fetchMock;
    };

    const move = (san: string, white: number) => ({
        san,
        uci: "",
        white,
        black: 0,
        draws: 0,
    });
    const stats = (...moves: ReturnType<typeof move>[]) => ({
        opening: null,
        white: 100,
        black: 0,
        draws: 0,
        moves,
    });

    it("treats castling as covered when the repertoire answers it", async () => {
        const node = playUciLine("e2e4 e7e5 g1f3 g8f6 f1e2 f8e7".split(" "))!;
        const castled = playUciMove(node, "e1g1")!.node;
        playUciMove(castled, "e8g8");

        mockExplorer([stats(move("O-O", 60), move("Nxe5", 25)), stats()]);
        const lines = await getFeedbackLines("black", node, {});

        expect(lines).toHaveLength(1);
        expect(lines[0]).toMatchObject({ odds: "1 in 4", fromNode: node });
        expect(lines[0].line).toContain("Nxe5");
    });

    it("keeps partial results when Lichess starts refusing requests", async () => {
        const root = playUciLine([])!;
        playUciMove(playUciMove(root, "e2e4")!.node, "e7e5");
        const fetchMock = mockExplorer([stats(move("e4", 50), move("d4", 50))]);

        const lines = await getFeedbackLines("black", root, {});
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(lines.map(({ line }) => line)).toEqual(["1.d4"]);
    });
});
