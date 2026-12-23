import { compareGames, GameExit } from "@/components/games/logic/compareGames";
import { Game } from "@/components/games/logic/types";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { playSanMove } from "@/components/utils/pgn";
import { Line, Player } from "@/lib/types/types";
import { moveToMoveHistory } from "@/lib/utils";

const toLine = (moves: string): Line => {
    let node = new MovesTreeNode();
    for (const san of moves.split(" ")) node = playSanMove(node, san)!;
    return node
        .getAllMoves()
        .map(({ from, to }) => ({ from, to, promotion: "x" }));
};

const repertoire = (color: Player, ...lines: string[]) => ({
    id: `${color}-${lines.length}-${lines[0] ?? ""}`,
    name: "Test",
    color,
    lines: lines.map(toLine),
});

let time = 0;
const game = (color: Player, points: Game["points"], moves: string): Game => ({
    url: `https://lichess.org/${++time}`,
    color,
    points,
    opponent: "opponent",
    playedAt: time,
    moves: moves.split(" "),
});

const summary = ({ kind, node, played, answers, ...exit }: GameExit) => ({
    kind,
    line: moveToMoveHistory(node),
    played: played.map((move) => move.getAlgebraicNotation()),
    answers: answers.map((move) => move.getAlgebraicNotation()),
    games: exit.games.length,
    lostPoints: exit.lostPoints,
});

const italian = repertoire("white", "e4 e5 Nf3 Nc6 Bc4 Bc5 c3", "e4 c5 Nf3");

describe("compareGames", () => {
    it("tells apart unanswered replies, forgotten moves and ended lines", () => {
        const { exits, checkedGames, movesInPrep } = compareGames(
            [
                game("white", 0, "e4 e5 Nf3 d6 d4"),
                game("white", 0, "e4 e5 Nf3 d6 Bc4"),
                game("white", 0, "e4 e5 Nf3 Nc6 Bb5 a6"),
                game("white", 0.5, "e4 c5 Nf3 d6 d4"),
                game("white", 1, "e4 c5 Nf3 Nc6"),
                game("white", 1, "e4 e5"),
            ],
            [italian]
        );

        expect(exits.map(summary)).toEqual([
            {
                kind: "unanswered",
                line: "e2e4 e7e5 g1f3",
                played: ["d6"],
                answers: ["Nc6"],
                games: 2,
                lostPoints: 2,
            },
            {
                kind: "forgotten",
                line: "e2e4 e7e5 g1f3 b8c6",
                played: ["Bb5"],
                answers: ["Bc4"],
                games: 1,
                lostPoints: 1,
            },
            {
                kind: "ended",
                line: "e2e4 c7c5 g1f3",
                played: ["Nc6", "d6"],
                answers: [],
                games: 2,
                lostPoints: 0.5,
            },
        ]);
        expect(checkedGames).toBe(6);
        expect(movesInPrep).toBeCloseTo(11 / 6);
    });

    it("counts a saved reply without an answer as unanswered", () => {
        const { exits } = compareGames(
            [game("black", 0, "e4 e5 Nf3 Nc6 Bb5 a6")],
            [repertoire("black", "e4 e5 Nf3 Nc6 Bb5")]
        );
        expect(exits.map(summary)).toEqual([
            {
                kind: "unanswered",
                line: "e2e4 e7e5 g1f3 b8c6 f1b5",
                played: ["a6"],
                answers: [],
                games: 1,
                lostPoints: 1,
            },
        ]);
    });

    it("follows a different order of moves back into the prep", () => {
        const { exits, movesInPrep } = compareGames(
            [game("white", 0, "Nf3 Nc6 e4 e5 Bc4 Nf6 d3")],
            [italian]
        );
        expect(exits.map(summary)).toMatchObject([
            // the line of the repertoire, not of the game
            { line: "e2e4 e7e5 g1f3 b8c6 f1c4", played: ["Nf6"] },
        ]);
        expect(movesInPrep).toBe(3);
    });

    it("combines repertoires of the same color", () => {
        const queens = repertoire("white", "d4 d5 c4");
        const { exits } = compareGames(
            [
                game("white", 0, "d4 Nf6 c4"),
                game("white", 0, "e4 e6 d4"),
                game("white", 0, "e4 e6 d4"),
            ],
            [italian, queens]
        );
        expect(exits.map(({ repertoire }) => repertoire.id)).toEqual([
            italian.id,
            queens.id,
        ]);
    });

    it("leaves out games that say nothing about the prep", () => {
        const comparison = compareGames(
            [
                game("white", 0, "c4 e5"),
                game("black", 0, "e4 c5"),
                game("black", 0, "d4 d5"),
            ],
            [italian, repertoire("white")]
        );
        expect(comparison).toEqual({
            exits: [],
            checkedGames: 0,
            withoutPrep: { white: 0, black: 2 },
            otherOpenings: { white: 1, black: 0 },
            unreadableGames: 0,
            movesInPrep: 0,
        });

        // an answer to 1.e4 says nothing about 1.d4, which is a gap
        const black = compareGames(
            [game("black", 0, "e4 c5"), game("black", 0, "d4 d5")],
            [repertoire("black", "e4 e5")]
        );
        expect(black.otherOpenings.black).toBe(1);
        expect(black.exits.map(summary)).toMatchObject([
            { kind: "unanswered", line: "", played: ["d4"] },
        ]);
    });

    it("counts games it can't read instead of calling them prepared", () => {
        const comparison = compareGames(
            [
                game("white", 0, "e4 e5 Nf3 ??? Bc4"),
                game("white", 0, "e4 e5 Ke3"),
                // the prep ends before the move that can't be read
                game("white", 0, "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 ???"),
            ],
            [italian]
        );
        expect(comparison.unreadableGames).toBe(2);
        expect(comparison.checkedGames).toBe(1);
        expect(comparison.exits).toHaveLength(1);
    });
});
