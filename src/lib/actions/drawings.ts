"use server";

import { getActiveUser, isTestMode } from "@/lib/auth";
import { writeTransaction } from "@/lib/neo4j";
import { DrawingArgs } from "../schema";
import { ServerActionResponse } from "../types/backend-types";
import { DrawingChange } from "../types/types";

// All drawings of a repertoire are loaded with it, so there has to be an end
const MAX_POSITIONS = 1000;
const MAX_SHAPES = 100;

const failed = {
    success: false,
    error: "Your last drawing wasn't saved. Try again.",
} as const;

const getChanged = (shapes: string[], change: DrawingChange) => {
    if (change.type === "clear") return [];
    const others = shapes.filter((shape) => shape !== change.shape);
    return change.type === "add" ? [...others, change.shape] : others;
};

/**
 * Draws or erases on one position of a repertoire. Takes the change and not
 * the result, so people drawing at the same time don't undo each other.
 * Belongs to the repertoire and not to a move, because moves are shared
 * between everyone's.
 */
export const changeDrawing = async (
    repertoireId: string,
    positionKey: string,
    change: DrawingChange
): ServerActionResponse<never> => {
    const parsed = DrawingArgs.safeParse({ repertoireId, positionKey, change });
    if (!parsed.success) return failed;

    if (isTestMode()) return { success: true };

    const user = await getActiveUser();
    if (!user) return { success: false, error: "Unauthorized" };

    const params = { repertoireId, positionKey, userId: user.id };

    try {
        return await writeTransaction(async (run) => {
            // Writing to the repertoire locks it until the end, so the next
            // change reads the result of this one
            const editable = await run(
                `MATCH (:User { id: $userId })-[:OWNS|HAS_EDIT_ACCESS]->
                    (r:Repertoire { id: $repertoireId })
                SET r._lock = true
                REMOVE r._lock
                RETURN r.id AS id`,
                params
            );
            if (editable.length === 0) return failed;

            const [{ positions, saved }] = await run<{
                positions: number;
                saved: string[] | null;
            }>(
                `MATCH (r:Repertoire { id: $repertoireId })
                OPTIONAL MATCH (r)-[:HAS_DRAWING]->
                    (d:Drawing { positionKey: $positionKey })
                RETURN d.shapes AS saved,
                    COUNT { (r)-[:HAS_DRAWING]->() } AS positions`,
                params
            );
            const shapes = getChanged(saved ?? [], parsed.data.change);

            if (shapes.length === 0) {
                await run(
                    `MATCH (:Repertoire { id: $repertoireId })-[:HAS_DRAWING]->
                        (d:Drawing { positionKey: $positionKey })
                    DETACH DELETE d`,
                    params
                );
                return { success: true };
            }

            if (shapes.length > MAX_SHAPES) {
                return {
                    success: false,
                    error: `A position can have up to ${MAX_SHAPES} arrows and circles.`,
                };
            }
            if (!saved && positions >= MAX_POSITIONS) {
                return {
                    success: false,
                    error: `You can draw on up to ${MAX_POSITIONS} positions in a repertoire. Clear some to draw here.`,
                };
            }

            await run(
                `MATCH (r:Repertoire { id: $repertoireId })
                MERGE (r)-[:HAS_DRAWING]->
                    (d:Drawing { positionKey: $positionKey })
                SET d.shapes = $shapes`,
                { ...params, shapes }
            );
            return { success: true };
        });
    } catch (e) {
        console.error("Saving a drawing failed:", e);
        return failed;
    }
};
