"use server";

import { MovesTreeNode } from "@/components/utils/MovesTree";
import { playUciLine } from "@/components/utils/uci";
import { getActiveUser } from "@/lib/auth";
import { writeTransaction } from "@/lib/neo4j";
import { LeavesArgs, LineArgs } from "../schema";
import { ServerActionResponse } from "../types/backend-types";

const EDITABLE_REPERTOIRE = `
    MATCH (:User { id: $userId })-[:OWNS|HAS_EDIT_ACCESS]->
        (r:Repertoire { id: $repertoireId })
`;

const ROOT_ID = new MovesTreeNode().getMoveHash();

const failed = {
    success: false,
    error: "The change couldn't be saved.",
} as const;

/**
 * Saves the last move of a line, given as UCI moves from the starting
 * position. Moves are shared between all repertoires, so the line is replayed
 * here, and nothing the browser sends about a move is trusted.
 */
export const addMove = async (
    repertoireId: string,
    line: string[]
): ServerActionResponse<never> => {
    const parsed = LineArgs.safeParse({ repertoireId, line });
    if (!parsed.success) return failed;

    const user = await getActiveUser();
    if (!user) return { success: false, error: "Unauthorized" };

    const lastNode = playUciLine(parsed.data.line);
    if (!lastNode) return failed;

    const moves = lastNode.getAllMoves().map((node) => {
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

    try {
        return await writeTransaction(async (run) => {
            const params = { userId: user.id, repertoireId };
            const editable = await run(
                `${EDITABLE_REPERTOIRE} RETURN r.id AS id`,
                params
            );
            if (editable.length === 0) return failed;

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
            await run(
                `${EDITABLE_REPERTOIRE}
                MATCH (leaf:Move { id: $leafId })
                OPTIONAL MATCH (r)-[old:LEAF]->(:Move { id: $parentId })
                DELETE old
                WITH DISTINCT r, leaf
                MERGE (r)-[:LEAF]->(leaf)`,
                {
                    ...params,
                    leafId: lastNode.getMoveHash(),
                    parentId: lastNode.parent.getMoveHash(),
                }
            );

            return { success: true };
        });
    } catch (e) {
        console.error("Saving a move failed:", e);
        return failed;
    }
};

/** Cuts lines from a repertoire, optionally making an earlier move a leaf. */
export const manageLeaves = async (
    repertoireId: string,
    remove: string[],
    add: string | undefined
): ServerActionResponse<never> => {
    const parsed = LeavesArgs.safeParse({ repertoireId, remove, add });
    if (!parsed.success) return failed;

    const user = await getActiveUser();
    if (!user) return { success: false, error: "Unauthorized" };

    const params = { ...parsed.data, userId: user.id };

    try {
        return await writeTransaction(async (run) => {
            const editable = await run(
                `${EDITABLE_REPERTOIRE} RETURN r.id AS id`,
                params
            );
            if (editable.length === 0) return failed;

            await run(
                `${EDITABLE_REPERTOIRE}
                MATCH (r)-[rel:LEAF]->(m:Move)
                WHERE m.id IN $remove
                DELETE rel`,
                params
            );

            // The starting position isn't a line, so it's never a leaf
            if (add && add !== ROOT_ID) {
                await run(
                    `${EDITABLE_REPERTOIRE}
                    MATCH (m:Move { id: $add })
                    MERGE (r)-[:LEAF]->(m)`,
                    params
                );
            }

            return { success: true };
        });
    } catch (e) {
        console.error("Cutting a line failed:", e);
        return failed;
    }
};
