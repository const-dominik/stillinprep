import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useSavedMoves } from "@/lib/context/saved-moves/SavedMovesContext";
import { MovesTreeNode } from "../utils/MovesTree";
import { parseMove } from "../utils/chessAlgebraicNotation";

/** Plays a move picked from a list, and saves it if it's new. */
export const usePlayMove = () => {
    const { setCurrentNode, setLastNode } = usePosition();
    const savedMoves = useSavedMoves();

    return (previousNode: MovesTreeNode, san: string) => {
        const [from, to, piece, board] = parseMove(san, previousNode);
        const { node, isNew } = previousNode.addMove(piece, from, to, board);
        setCurrentNode(node);
        setLastNode(node);

        if (isNew) savedMoves?.save(node);
    };
};
