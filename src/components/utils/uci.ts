import { fileAndRankToPosition } from "@/lib/chess";
import { Pieces, UCIPromotionPiece } from "@/lib/types/types";
import { getBoardAfterMove, getLegalMoves } from "./chessLogic";
import { MovesTreeNode } from "./MovesTree";

const promotionPieces: Record<
    UCIPromotionPiece,
    { white: Pieces; black: Pieces }
> = {
    q: { white: Pieces.WHITE_QUEEN, black: Pieces.BLACK_QUEEN },
    r: { white: Pieces.WHITE_ROOK, black: Pieces.BLACK_ROOK },
    b: { white: Pieces.WHITE_BISHOP, black: Pieces.BLACK_BISHOP },
    n: { white: Pieces.WHITE_KNIGHT, black: Pieces.BLACK_KNIGHT },
};

/**
 * Adds a move in UCI notation, such as "e2e4" or "e7e8q", to the tree.
 * Returns null when the move isn't legal.
 */
export const playUciMove = (
    node: MovesTreeNode,
    uci: string
): { node: MovesTreeNode; isNew: boolean } | null => {
    const from = fileAndRankToPosition(uci.slice(0, 2));
    const to = fileAndRankToPosition(uci.slice(2, 4));
    const promotion = promotionPieces[uci[4] as UCIPromotionPiece];

    const legalMove = getLegalMoves(node, from).find(
        ([[y, x]]) => y === to[0] && x === to[1]
    );

    if (!legalMove) return null;

    const [, moveType] = legalMove;
    if ((moveType === "promotion") !== Boolean(promotion)) return null;

    const board = getBoardAfterMove(
        node.board,
        from,
        to,
        moveType,
        promotion?.[node.getCurrentPlayer()] ?? Pieces.EMPTY
    );

    return node.addMove(board[to[0]][to[1]], from, to, board);
};

/**
 * Plays moves from the starting position. Null if any of them is illegal.
 * Lines played from the same `start` share a tree.
 */
export const playUciLine = (
    line: string[],
    start = new MovesTreeNode()
): MovesTreeNode | null => {
    let node = start;

    for (const uci of line) {
        const played = playUciMove(node, uci);
        if (!played) return null;
        node = played.node;
    }

    return node;
};
