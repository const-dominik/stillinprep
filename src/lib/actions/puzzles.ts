"use server";

import { getActiveUser } from "../auth";
import { readQuery, writeTransaction } from "../neo4j";
import { PuzzleResultSchema, SpacedPuzzleDataSchema } from "../schema";
import { reviewPuzzle } from "../spacedRepetition";
import { ServerActionResponse } from "../types/backend-types";
import { SpacedPuzzleData } from "../types/types";

const failed = (what: string) =>
    ({
        success: false,
        error: `Couldn't ${what}. Try again in a minute.`,
    }) as const;

export const getSpacedRepetitionData =
    async (): ServerActionResponse<SpacedPuzzleData> => {
        const user = await getActiveUser();
        if (!user) return { success: false, error: "Unauthorized" };

        try {
            const [progress] = await readQuery<{ puzzles: string }>(
                `MATCH (:User { id: $userId })-[:HAS_PUZZLE_PROGRESS]->
                    (progress:PuzzleProgress)
                RETURN progress.puzzles AS puzzles`,
                { userId: user.id }
            );

            return {
                success: true,
                value: SpacedPuzzleDataSchema.parse(
                    progress ?? { puzzles: "{}" }
                ),
            };
        } catch (e) {
            console.error("Loading puzzle progress failed:", e);
            return failed("load your puzzle progress");
        }
    };

/**
 * Schedules the next review of each position, given the number of mistakes
 * made in it.
 */
export const saveSpacedRepetitionData = async (
    puzzleResult: Record<string, number>
): ServerActionResponse<never> => {
    const parsed = PuzzleResultSchema.safeParse(puzzleResult);
    if (!parsed.success) return failed("save your puzzle progress");

    const user = await getActiveUser();
    if (!user) return { success: false, error: "Unauthorized" };

    try {
        await writeTransaction(async (run) => {
            // Writing first locks the node, so two quick saves can't
            // overwrite each other
            const [progress] = await run<{ puzzles: string }>(
                `MATCH (user:User { id: $userId })
                MERGE (user)-[:HAS_PUZZLE_PROGRESS]->(progress:PuzzleProgress)
                ON CREATE SET progress.puzzles = "{}"
                SET progress.updatedAt = datetime()
                RETURN progress.puzzles AS puzzles`,
                { userId: user.id }
            );

            const { puzzles } = SpacedPuzzleDataSchema.parse(progress);
            const now = new Date();

            for (const [id, mistakes] of Object.entries(parsed.data)) {
                puzzles[id] = reviewPuzzle(puzzles[id], mistakes, now);
            }

            await run(
                `MATCH (:User { id: $userId })-[:HAS_PUZZLE_PROGRESS]->
                    (progress:PuzzleProgress)
                SET progress.puzzles = $puzzles`,
                { userId: user.id, puzzles: JSON.stringify(puzzles) }
            );
        });

        return { success: true };
    } catch (e) {
        console.error("Saving puzzle progress failed:", e);
        return failed("save your puzzle progress");
    }
};
