import { Pieces } from "@/lib/types/types";
import type { MovesTreeNode } from "./MovesTree";

export const moveToMoveHistory = (
    move: MovesTreeNode,
    separator: string = " "
): string => {
    const moves = [];

    while (move.piece !== Pieces.EMPTY) {
        moves.push(move.getUci());
        move = move.parent;
    }

    return moves.toReversed().join(separator);
};

export const getTreeLeavesHashes = (root: MovesTreeNode): string[] => {
    if (root.children.length === 0) return [root.getMoveHash()];

    const leaves = root.children.map(getTreeLeavesHashes);

    return leaves.flat();
};

export const getTreeLeaves = (root: MovesTreeNode): MovesTreeNode[] => {
    if (root.children.length === 0) return [root];

    const leaves = root.children.map(getTreeLeaves);
    return leaves.flat();
};
