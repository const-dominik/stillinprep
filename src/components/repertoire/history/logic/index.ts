import { MovesTreeNode } from "@/components/utils/MovesTree";
import { GroupedMoves } from "@/lib/types/types";

/** The move after `node` on the way to `lastNode`, if there is one. */
export const getNextOnPath = (
    node: MovesTreeNode,
    lastNode: MovesTreeNode
): MovesTreeNode | null => {
    let current = lastNode;

    while (current.parent !== current) {
        if (current.parent === node) return current;
        current = current.parent;
    }

    return null;
};

export const getOtherSavedLines = (
    node: MovesTreeNode,
    lastNode: MovesTreeNode
) => {
    const nextMove = getNextOnPath(node, lastNode);
    return node.children.filter((child) => child !== nextMove);
};

export const getGroupedMoves = (lastNode: MovesTreeNode): GroupedMoves => {
    const allMoves = lastNode.getAllMoves();

    const groupedMoves: GroupedMoves = [];

    let moveNumber = 1;
    for (let i = 0; i < allMoves.length; i += 2) {
        groupedMoves.push({
            moveNumber,
            whiteMove: allMoves[i],
            blackMove: allMoves[i + 1],
        });
        moveNumber++;
    }

    return groupedMoves;
};
