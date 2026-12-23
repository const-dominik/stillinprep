import { MovesTreeNode } from "@/components/utils/MovesTree";

/** A move with its number: "3.Bb5" or "3...a6" */
export const withNumber = (node: MovesTreeNode) =>
    `${node.moveId}${node.player === "white" ? "." : "..."}${node.getAlgebraicNotation()}`;
