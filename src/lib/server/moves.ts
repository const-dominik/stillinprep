import "server-only";

import { MovesTreeNode } from "@/components/utils/MovesTree";
import { writeTransaction } from "../neo4j";

type Run = Parameters<Parameters<typeof writeTransaction>[0]>[0];

export const ROOT_ID = new MovesTreeNode().getMoveHash();

// Every move has a single parent, so walking up from a leaf is linear. Starting
// at the root instead would walk every line of every user.
export const LINE_TO_LEAF = `
    MATCH path = (leaf)<-[:IS_PARENT_OF*1..]-(:Move { id: $rootId })
    RETURN [move IN tail(reverse(nodes(path))) |
        move { .from, .to, .promotion }] AS line
`;

/** Saves moves, which all users share. Parents have to be included. */
export const writeMoves = async (run: Run, nodes: MovesTreeNode[]) => {
    const moves = nodes.map((node) => {
        const promotion = node.promotedTo();
        return {
            id: node.getMoveHash(),
            parentId: node.parent.getMoveHash(),
            name: node.getAlgebraicNotation(),
            from: node.from,
            to: node.to,
            promotion: promotion ? promotion[1] : "x",
        };
    });

    await run(
        `MERGE (root:Move { id: $rootId })
        ON CREATE SET root.name = "root"`,
        { rootId: ROOT_ID }
    );
    await run(
        `UNWIND $moves AS move
        MERGE (m:Move { id: move.id })
        ON CREATE SET
            m.name = move.name,
            m.from = move.from,
            m.to = move.to,
            m.promotion = move.promotion`,
        { moves }
    );
    await run(
        `UNWIND $moves AS move
        MATCH (p:Move { id: move.parentId })
        MATCH (m:Move { id: move.id })
        MERGE (p)-[:IS_PARENT_OF]->(m)`,
        { moves }
    );
};
