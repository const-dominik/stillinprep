import { Slide } from "@/components/board/slides";
import { FENToChessboard } from "@/lib/chess";

/** 1. e4 c6 2. d4 d5 3. f3 dxe4 4. fxe4 e5 5. Nf3, one position per move. */
const positions: { fen: string; move?: Slide }[] = [
    { fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR" },
    {
        fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR",
        move: { from: [6, 4], to: [4, 4] },
    },
    {
        fen: "rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR",
        move: { from: [1, 2], to: [2, 2] },
    },
    {
        fen: "rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR",
        move: { from: [6, 3], to: [4, 3] },
    },
    {
        fen: "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR",
        move: { from: [1, 3], to: [3, 3] },
    },
    {
        fen: "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/5P2/PPP3PP/RNBQKBNR",
        move: { from: [6, 5], to: [5, 5] },
    },
    {
        fen: "rnbqkbnr/pp2pppp/2p5/8/3Pp3/5P2/PPP3PP/RNBQKBNR",
        move: { from: [3, 3], to: [4, 4] },
    },
    {
        fen: "rnbqkbnr/pp2pppp/2p5/8/3PP3/8/PPP3PP/RNBQKBNR",
        move: { from: [5, 5], to: [4, 4] },
    },
    {
        fen: "rnbqkbnr/pp3ppp/2p5/4p3/3PP3/8/PPP3PP/RNBQKBNR",
        move: { from: [1, 4], to: [3, 4] },
    },
    {
        fen: "rnbqkbnr/pp3ppp/2p5/4p3/3PP3/5N2/PPP3PP/RNBQKB1R",
        move: { from: [7, 6], to: [5, 5] },
    },
];

export const line = positions.map(({ fen, move }) => ({
    board: FENToChessboard(fen),
    move,
}));

/** Positions in the line, as the number of moves played */
export const AFTER_F3 = 5;
export const AFTER_E5 = 8;
export const AFTER_NF3 = 9;
