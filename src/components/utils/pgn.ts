import { parseMove } from "./chessAlgebraicNotation";
import { MovesTreeNode } from "./MovesTree";

/** Cuts nested variations, which can contain more variations. */
const cutVariations = (moves: string) => {
    let depth = 0;
    let result = "";
    for (const char of moves) {
        if (char === "(") depth++;
        else if (char === ")") depth = Math.max(0, depth - 1);
        else if (depth === 0) result += char;
    }
    return result;
};

/** Moves of the main line of one game, without comments and annotations. */
export const getPgnMoves = (pgn: string): string[] => {
    const moves = pgn
        .replace(/^\s*\[\w+\s+"(?:\\.|[^"\\])*"\]\s*$/gm, " ") // tags
        .replace(/\{[^}]*\}/g, " ") // comments
        .replace(/;.*$/gm, " ");

    return cutVariations(moves)
        .replace(/\$\d+/g, " ") // annotations, such as $1 for a good move
        .replace(/\d+\.+/g, " ") // move numbers
        .split(/\s+/)
        .map((move) => move.replace(/[!?]+$/, ""))
        .filter((move) => /^(?:[KQRBNa-h]|[O0]-[O0])/.test(move));
};

/**
 * Plays a move in standard notation, such as "Nf3", and adds it to the tree.
 * Returns null when it can't be played.
 */
export const playSanMove = (
    node: MovesTreeNode,
    san: string
): MovesTreeNode | null => {
    try {
        const [from, to, , board] = parseMove(san, node);
        return node.addMove(board[to[0]][to[1]], from, to, board).node;
    } catch {
        return null;
    }
};
