import { MovesTreeNode } from "@/components/utils/MovesTree";
import { playSanMove } from "@/components/utils/pgn";
import { getPositionKey } from "@/lib/utils";

/** Replays games in one tree, as most of them share their first moves. */
export const createReplay = () => {
    const root = new MovesTreeNode();
    const next = new Map<MovesTreeNode, Map<string, MovesTreeNode | null>>();
    const keys = new Map<MovesTreeNode, string>();

    const play = (node: MovesTreeNode, san: string) => {
        const known = next.get(node) ?? new Map();
        next.set(node, known);
        if (!known.has(san)) known.set(san, playSanMove(node, san));
        return known.get(san) as MovesTreeNode | null;
    };

    return {
        root,
        /** The starting position and the one after each move. */
        replay: (moves: string[]) => {
            const nodes = [root];
            for (const san of moves) {
                const node = play(nodes.at(-1)!, san);
                if (!node) break;
                nodes.push(node);
            }
            return nodes;
        },
        keyOf: (node: MovesTreeNode) => {
            const key = keys.get(node) ?? getPositionKey(node.getFEN());
            keys.set(node, key);
            return key;
        },
    };
};
