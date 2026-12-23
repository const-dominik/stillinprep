"use server";

import { getActiveUser } from "@/lib/auth";
import { writeQuery } from "@/lib/neo4j";
import { DrawingArgs } from "../schema";
import { ServerActionResponse } from "../types/backend-types";

const failed = {
    success: false,
    error: "The drawing couldn't be saved.",
} as const;

/**
 * Replaces what's drawn on one position of a repertoire. Belongs to the
 * repertoire and not to a move, because moves are shared between everyone's.
 */
export const saveDrawing = async (
    repertoireId: string,
    positionKey: string,
    shapes: string[]
): ServerActionResponse<never> => {
    const parsed = DrawingArgs.safeParse({ repertoireId, positionKey, shapes });
    if (!parsed.success) return failed;

    const user = await getActiveUser();
    if (!user) return { success: false, error: "Unauthorized" };

    const change =
        parsed.data.shapes.length > 0
            ? `MERGE (r)-[:HAS_DRAWING]->
                (d:Drawing { positionKey: $positionKey })
            SET d.shapes = $shapes`
            : `OPTIONAL MATCH (r)-[:HAS_DRAWING]->
                (d:Drawing { positionKey: $positionKey })
            DETACH DELETE d`;

    try {
        const saved = await writeQuery(
            `MATCH (:User { id: $userId })-[:OWNS|HAS_EDIT_ACCESS]->
                (r:Repertoire { id: $repertoireId })
            WITH DISTINCT r
            ${change}
            RETURN DISTINCT $repertoireId AS id`,
            { ...parsed.data, userId: user.id }
        );

        return saved.length > 0 ? { success: true } : failed;
    } catch (e) {
        console.error("Saving a drawing failed:", e);
        return failed;
    }
};
