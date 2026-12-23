import { LichessMovePopularityResponse } from "@/lib/schema";
import { ExplorerOptions, LichessResponse } from "@/lib/types/types";
import { MovesTreeNode } from "../utils/MovesTree";
import { parseMove } from "../utils/chessAlgebraicNotation";
import { addMoveToDb } from "./chessboard/logic";

export class ExplorerError extends Error {}

/** Opening statistics from Lichess, through our own API route. */
export const fetchExplorer = async (
    options: ExplorerOptions,
    signal?: AbortSignal
): Promise<LichessResponse> => {
    const params = new URLSearchParams({
        db: options.database ?? "players",
        fen: options.fen,
        moves: String(options.moves ?? 12),
    });

    if (options.speeds?.length) params.set("speeds", options.speeds.join(","));
    if (options.ratings?.length) {
        params.set("ratings", options.ratings.join(","));
    }

    const response = await fetch(`/api/explorer?${params}`, { signal });
    if (!response.ok) {
        throw new ExplorerError(`Opening explorer returned ${response.status}`);
    }

    return LichessMovePopularityResponse.parse(await response.json());
};

export const setLineOnClick = (
    setCurrentNode: (n: MovesTreeNode) => void,
    setLastNode: (n: MovesTreeNode) => void,
    previousNode: MovesTreeNode,
    move: string,
    repertoireId: string
) => {
    const [from, to, piece, newBoard] = parseMove(move, previousNode);
    const { node, isNew } = previousNode.addMove(piece, from, to, newBoard);
    setCurrentNode(node);
    setLastNode(node);

    if (isNew) {
        addMoveToDb(node, repertoireId);
    }
};
