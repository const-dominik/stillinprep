import { MovesTreeNode } from "@/components/utils/MovesTree";
import { getPgnMoves, playSanMove } from "@/components/utils/pgn";

describe("getPgnMoves", () => {
    it("reads a game from Chess.com", () => {
        const pgn = `[Event "Live Chess"]
[White "dana"]
[Black "a [tricky] \\"name\\""]
[Result "1-0"]
[Link "https://www.chess.com/game/live/1"]

1. e4 {[%clk 0:09:58.4]} 1... e5 {[%clk 0:09:59]} 2. Nf3 {[%clk 0:09:50]} 2... Nc6 3. Bb5 1-0
`;
        expect(getPgnMoves(pgn)).toEqual(["e4", "e5", "Nf3", "Nc6", "Bb5"]);
    });

    it("keeps only the main line", () => {
        expect(
            getPgnMoves(
                `1.e4! $1 e5 (1...c5 2.Nf3 (2.c3 d5) 2...d6) 2.Nf3?! {a (note)} Nc6 ; the rest 3.a3
3.Bc4 Bc5 4.O-O Nf6 5.b4 *`
            )
        ).toEqual("e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 b4".split(" "));
        expect(getPgnMoves("")).toEqual([]);
    });
});

describe("playSanMove", () => {
    const play = (moves: string) =>
        moves
            .split(" ")
            .reduce<MovesTreeNode | null>(
                (node, san) => node && playSanMove(node, san),
                new MovesTreeNode()
            );

    it("plays captures, checks, castling, en passant and promotions", () => {
        const sharp =
            "e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6";
        expect(play(sharp)!.getFEN()).toBe(
            "rnb1kb1r/p2p1ppp/2p5/1B3Nqn/4Pp2/3P4/PPP3PP/RNBQ1K1R w kq - 0 10"
        );
        expect(play("e4 a6 e5 d5 exd6 a5 dxc7 a4 cxb8=N")!.getUci()).toBe(
            "c7b8n"
        );
        expect(play("e4 e5 Nf3 Nc6 Bc4 Bc5 O-O")!.castled()).toBe("short");
    });

    it("returns null for moves that can't be played", () => {
        expect(play("e5")).toBeNull();
        expect(play("Nd4")).toBeNull();
        expect(play("zz")).toBeNull();
    });
});
