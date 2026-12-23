import { parseMove } from "@/components/utils/chessAlgebraicNotation";
import { getLegalMoves } from "@/components/utils/chessLogic";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { mergePathsIntoTree } from "@/components/utils/parseDbResponse";
import { playUciLine, playUciMove } from "@/components/utils/uci";
import { Pieces } from "@/lib/types/types";
import { FENToChessboard, positionToAlgebraicNotation } from "@/lib/utils";

const play = (line: string) => {
    const node = playUciLine(line.split(" "));
    if (!node) throw new Error(`Illegal line: ${line}`);
    return node;
};

const perft = (node: MovesTreeNode, depth: number): number => {
    if (depth === 0) return 1;
    let count = 0;

    for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
            for (const [to, type] of getLegalMoves(node, [y, x])) {
                const uci =
                    positionToAlgebraicNotation([y, x]) +
                    positionToAlgebraicNotation(to);
                const suffixes =
                    type === "promotion" ? ["q", "r", "b", "n"] : [""];
                for (const suffix of suffixes) {
                    const next = playUciMove(node, uci + suffix)!.node;
                    count += perft(next, depth - 1);
                    next.remove();
                }
            }
        }
    }

    return count;
};

describe("move generation", () => {
    it("finds every position from the start", () => {
        expect(perft(new MovesTreeNode(), 3)).toBe(8902);
    });

    it("finds every position with castling, pins, en passant and promotions", () => {
        const kiwipete = new MovesTreeNode(
            Pieces.EMPTY,
            [0, 0],
            [0, 0],
            FENToChessboard(
                "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R"
            )
        );
        expect(perft(kiwipete, 2)).toBe(2039);
    });
});

describe("castling", () => {
    const captureH1 = "g2g3 b7b6 g1h3 c8b7 f1g2 b7g2 e2e3 g2h1";

    it("isn't possible after the rook was captured", () => {
        const node = play(captureH1);
        expect(node.checkCastlingRigths()).toBe("long");
        expect(node.getFEN()).toContain(" Qkq ");
        expect(playUciMove(node, "e1g1")).toBeNull();
    });

    it("isn't possible after the king moved and came back", () => {
        const node = play("e2e4 e7e5 g1f3 g8f6 f1e2 f8e7 e1f1 e8f8 f1e1 f8e8");
        expect(node.checkCastlingRigths()).toBe("none");
        expect(node.getFEN()).toContain(" w - ");
    });

    it("reads both castling notations", () => {
        const node = play("e2e4 e7e5 g1f3 g8f6 f1e2 f8e7");
        expect(parseMove("O-O", node)[1]).toEqual([7, 6]);
        expect(parseMove("0-0", node)[1]).toEqual([7, 6]);
    });
});

describe("FEN", () => {
    it("resets the halfmove clock on captures and pawn moves", () => {
        expect(play("g1f3 b8c6").getFEN()).toMatch(/ 2 2$/);
        expect(play("g1f3 b8c6 f3e5 c6e5").getFEN()).toMatch(/ 0 3$/);
        expect(play("g1f3 b8c6 e2e4").getFEN()).toMatch(/ 0 2$/);
    });
});

describe("notation", () => {
    it("ignores pinned pieces when a move could be ambiguous", () => {
        // The c3 knight is pinned by the b4 bishop, so only the other one moves
        const node = play("d2d4 e7e6 b1c3 f8b4 e2e3 a7a6 g1e2");
        expect(node.getAlgebraicNotation()).toBe("Ne2");
    });

    const promotion = "a2a4 b7b5 a4b5 a7a6 b5a6 b8c6 a6a7 a8b8 a7b8";

    it("writes promotions without the starting rank", () => {
        expect(play(`${promotion}q`).getAlgebraicNotation()).toBe("axb8=Q");
    });

    it("gives moves after different promotions different ids", () => {
        expect(play(`${promotion}q g8f6`).getMoveHash()).not.toBe(
            play(`${promotion}n g8f6`).getMoveHash()
        );
    });

    it("keeps the ids of moves that are already stored", () => {
        expect(new MovesTreeNode().getMoveHash()).toBe(
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        );
    });
});

it("merges lines with common moves into one tree", () => {
    const [root, last] = mergePathsIntoTree([
        [{ from: [6, 4], to: [4, 4], promotion: "x" }],
        [
            { from: [6, 4], to: [4, 4], promotion: "x" },
            { from: [1, 4], to: [3, 4], promotion: "x" },
        ],
    ]);
    expect(root.children).toHaveLength(1);
    expect(last.getAlgebraicNotation()).toBe("e5");
});
