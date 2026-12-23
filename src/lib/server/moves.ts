import "server-only";

import { MovesTreeNode } from "@/components/utils/MovesTree";
import { writeTransaction } from "../neo4j";

type Run = Parameters<Parameters<typeof writeTransaction>[0]>[0];

export const ROOT_ID = new MovesTreeNode().getMoveHash();

/** Saves moves, which all repertoires share. Parents have to be included. */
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
