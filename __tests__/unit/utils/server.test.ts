import { playUciLine } from "@/components/utils/uci";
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
