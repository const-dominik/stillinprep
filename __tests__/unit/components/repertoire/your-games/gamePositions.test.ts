import {
    countMoves,
    getPositions,
} from "@/components/repertoire/your-games/logic/gamePositions";
import { Game } from "@/components/repertoire/your-games/logic/types";
import { getUsualMove } from "@/components/repertoire/your-games/logic/useGamePosition";
import { playUciLine } from "@/components/utils/uci";
import { getPositionKey } from "@/lib/chess";
import { GameStatsArgs } from "@/lib/schema";
import { Player } from "@/lib/types/types";

const play = (
    count: number,
    moves: string,
    points: Game["points"] = 1,
    color: Player = "white"
): Game[] =>
    Array.from({ length: count }, () => ({
        color,
        points,
        moves: moves.split(" "),
    }));

const keyOf = (...line: string[]) =>
    getPositionKey(playUciLine(line)!.getFEN());

const positionsOf = (games: Game[]) =>
    getPositions(countMoves(games, "white").moves);

it("adds up a position's games, whatever order led to it", () => {
    const games = [
        ...play(3, "d4 d5 c4 e6 Nc3", 0),
        ...play(3, "c4 e6 d4 d5 Nc3", 1),
        ...play(2, "d4 d5 c4 e6 Nf3", 1),
        ...play(9, "d4 d5 c4 e6 g3", 1, "black"),
    ];
    expect(countMoves(games, "white").games).toBe(8);

    const positions = positionsOf(games);
    expect(positions.get(keyOf("d2d4", "e7e6", "c2c4", "d7d5"))).toEqual({
        games: 8,
        // Nf3 came up only twice
        moves: [{ san: "Nc3", uci: "b1c3", games: 6, points: 3 }],
    });
    // Neither order was common before they met
    expect(positions.get(keyOf("d2d4"))).toBeUndefined();
});

it("keeps only positions from more than five games", () => {
    expect(countMoves(play(5, "e4 e5 Nf3"), "white").moves).toEqual([]);
    expect(
        countMoves([...play(3, "e4 e5 Nf3"), ...play(3, "e4 c5 Nf3")], "white")
            .moves
    ).toEqual([{ line: ["e2e4"], games: 6, points: 6 }]);
});

it("counts a game once when it repeats a position", () => {
    const positions = positionsOf(play(6, "Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 e4"));
    expect(positions.get(keyOf("g1f3"))!.games).toBe(6);
    expect(positions.get(keyOf())!.moves).toHaveLength(1);
});

it("needs a common move to call it usual", () => {
    const start = keyOf();
    expect(getUsualMove(positionsOf(play(5, "e4 e5")).get(start))).toBeNull();
    expect(getUsualMove(positionsOf(play(6, "e4 e5")).get(start))?.san).toBe(
        "e4"
    );
});

it("uses a game up to the move it can't read, and says so", () => {
    const { moves, unreadableGames } = countMoves(
        play(6, "e4 ??? Nf3"),
        "white"
    );
    expect(unreadableGames).toBe(6);
    expect(moves.map(({ line }) => line)).toEqual([["e2e4"]]);
});

it("makes counts that the server accepts", () => {
    const games = play(
        6,
        "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 Bxf7+ Kxf7 Ng5+ Kg8"
    );
    const stats = {
        lichess: "dana",
        chesscom: "",
        speed: "all",
        loadedAt: 1,
        white: countMoves(games, "white"),
        black: countMoves([], "black"),
    };
    expect(stats.white.moves).toHaveLength(14);
    expect(GameStatsArgs.safeParse(stats).success).toBe(true);
});
