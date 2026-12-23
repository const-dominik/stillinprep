import {
    getGamePositions,
    getUsualLines,
    getUsualMove,
} from "@/components/games/logic/gamePositions";
import { Game } from "@/components/games/logic/types";
import { playUciLine } from "@/components/utils/uci";
import { Player } from "@/lib/types/types";
import { moveToMoveHistory } from "@/lib/utils";

const play = (
    count: number,
    moves: string,
    points: Game["points"] = 1,
    color: Player = "white"
): Game[] =>
    Array.from({ length: count }, (_, index) => ({
        url: `https://lichess.org/${index}`,
        color,
        opponent: "opponent",
        points,
        playedAt: index,
        moves: moves.split(" "),
    }));

const linesOf = (games: Game[], color: Player) =>
    getUsualLines(getGamePositions(games, color), color).map(
        ({ node, games }) => [moveToMoveHistory(node), games]
    );

it("counts moves by position, whatever order led to it", () => {
    const positions = getGamePositions(
        [
            ...play(2, "d4 d5 c4 e6 Nc3", 0),
            ...play(2, "c4 e6 d4 d5 Nc3", 1),
            ...play(1, "d4 d5 c4 e6 Nf3", 1),
            ...play(5, "d4 d5 c4 e6 g3", 1, "black"),
        ],
        "white"
    );
    const node = playUciLine(["d2d4", "e7e6", "c2c4", "d7d5"])!;
    const position = positions.get(node)!;

    expect(position.games).toBe(5);
    expect(getUsualMove(position)).toMatchObject({
        uci: "b1c3",
        games: 4,
        points: 2,
    });
    expect(positions.get(playUciLine(["a2a3"])!)).toBeUndefined();
    expect(getUsualMove(undefined)).toBeNull();
});

it("builds lines from habits, ending with a move of the user", () => {
    const games = [
        ...play(5, "e4 e5 Nf3 Nc6 Bc4 Bc5"),
        ...play(3, "e4 e5 Nf3 Nc6 Bb5"),
        ...play(4, "e4 c5 Nf3 d6"),
        ...play(2, "e4 e6 d4 d5"),
        ...play(4, "d4 d5 c4"),
    ];
    expect(linesOf(games, "white")).toEqual([
        ["e2e4 e7e5 g1f3 b8c6 f1c4", 5],
        ["e2e4 c7c5 g1f3", 4],
    ]);
    expect(linesOf(games, "black")).toEqual([]);
});

it("answers the first moves of opponents when playing Black", () => {
    const games = [
        ...play(3, "e4 c6 d4 d5", 1, "black"),
        ...play(4, "d4 Nf6 c4", 1, "black"),
        ...play(3, "c4", 1, "black"),
    ];
    expect(linesOf(games, "black")).toEqual([
        ["d2d4 g8f6", 4],
        ["e2e4 c7c6 d2d4 d7d5", 3],
    ]);
});
