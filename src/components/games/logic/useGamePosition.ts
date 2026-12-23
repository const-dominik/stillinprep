import { MovesTreeNode } from "@/components/utils/MovesTree";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { useMemo } from "react";
import { getGamePositions, getUsualMove } from "./gamePositions";
import { useSavedCheck } from "./savedCheck";

/** What the checked games say about a position of the open repertoire. */
export const useGamePosition = (node: MovesTreeNode) => {
    const { color } = useRepertoire();
    const check = useSavedCheck();

    return useMemo(() => {
        if (!check) return null;
        const positions = getGamePositions(check.games, color);
        const position = positions.get(node);
        const isUsersTurn = node.getCurrentPlayer() === color;

        return {
            query: check.query,
            totalGames: positions.games,
            position,
            isUsersTurn,
            usualMove: isUsersTurn ? getUsualMove(position) : null,
        };
    }, [check, color, node]);
};
