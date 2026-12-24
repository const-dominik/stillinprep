import { MovesTreeNode } from "@/components/utils/MovesTree";
import { getPositionKey } from "@/lib/chess";
import { useGameStats } from "@/lib/context/game-stats/GameStatsContext";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { MIN_POSITION_GAMES } from "@/lib/schema";
import { useMemo } from "react";
import { GamePosition } from "./gamePositions";

/** The user's most played move, or null when it's too rare to be a habit. */
export const getUsualMove = (position: GamePosition | undefined) => {
    const [move] = position?.moves ?? [];
    return move && move.games >= MIN_POSITION_GAMES ? move : null;
};

/** What the user's own games say about a position of the open repertoire. */
export const useGamePosition = (node: MovesTreeNode) => {
    const { color } = useRepertoire();
    const { stats, positions } = useGameStats();

    return useMemo(() => {
        if (!stats || !positions) return null;
        const { games, unreadableGames } = stats[color];
        const common = positions[color].get(getPositionKey(node.getFEN()));
        // No move leads to the starting position, but all games have it
        const isStart = node === node.parent;
        const position = isStart
            ? { games, moves: common?.moves ?? [] }
            : common;
        const isUsersTurn = node.getCurrentPlayer() === color;

        return {
            totalGames: games,
            unreadableGames,
            position,
            isUsersTurn,
            usualMove: isUsersTurn ? getUsualMove(position) : null,
        };
    }, [stats, positions, color, node]);
};
