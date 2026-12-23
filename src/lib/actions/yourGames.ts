"use server";

import { getPositions } from "@/components/repertoire/your-games/logic/gamePositions";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { playUciLine } from "@/components/utils/uci";
import { getActiveUser, isTestMode } from "../auth";
import { readQuery, writeQuery, writeTransaction } from "../neo4j";
import {
    GamesInfo,
    GameStatsArgs,
    MIN_POSITION_GAMES,
    SavedGamesInfo,
    SavedReachedMoves,
} from "../schema";
import { LINE_TO_LEAF, ROOT_ID, writeMoves } from "../server/moves";
import { ServerActionResponse } from "../types/backend-types";
import { GameStats, ReachedMove } from "../types/types";
import { getPositionKey, positionToAlgebraicNotation } from "../utils";

const unauthorized = { success: false, error: "Unauthorized" } as const;
const failed = {
    success: false,
    error: "Your games weren't saved. Try again.",
} as const;

/*
 * Counts are on relationships from the user to moves, which all users share.
 * Queries always start at the user, as common moves have many of them.
 */

/** What the signed-in user played in their own games. Only they can see it. */
export const getGameStats = async (): ServerActionResponse<GameStats> => {
    if (isTestMode()) return { success: true };

    const user = await getActiveUser();
    if (!user) return unauthorized;

    try {
        const [saved] = await readQuery(
            `MATCH (u:User { id: $userId })
            WHERE u.gamesInfo IS NOT NULL
            CALL (u) {
                MATCH (u)-[reached:REACHED]->(leaf:Move)
                CALL (leaf) { ${LINE_TO_LEAF} }
                RETURN collect(reached {
                    .whiteGames, .whitePoints, .blackGames, .blackPoints, line
                }) AS moves
            }
            RETURN u.gamesInfo AS info, moves`,
            { userId: user.id, rootId: ROOT_ID }
        );
        if (!saved) return { success: true };

        const info = SavedGamesInfo.parse(saved.info);
        const white: ReachedMove[] = [];
        const black: ReachedMove[] = [];
        for (const move of SavedReachedMoves.parse(saved.moves)) {
            const line = move.line.map(
                ({ from, to, promotion }) =>
                    `${positionToAlgebraicNotation(from)}${positionToAlgebraicNotation(to)}${promotion === "x" ? "" : promotion.toLowerCase()}`
            );
            const { whiteGames, whitePoints, blackGames, blackPoints } = move;
            if (whiteGames) {
                white.push({
                    line,
                    games: whiteGames,
                    points: whitePoints ?? 0,
                });
            }
            if (blackGames) {
                black.push({
                    line,
                    games: blackGames,
                    points: blackPoints ?? 0,
                });
            }
        }

        return {
            success: true,
            value: {
                ...info,
                white: { ...info.white, moves: white },
                black: { ...info.black, moves: black },
            },
        };
    } catch (e) {
        console.error("Loading game statistics failed:", e);
        return failed;
    }
};

/**
 * Replaces what was saved before, so loading games again never counts them
 * twice. The browser does the counting, and whole games aren't sent.
 */
export const saveGameStats = async (
    stats: GameStats
): ServerActionResponse<never> => {
    const parsed = GameStatsArgs.safeParse(stats);
    if (!parsed.success) return failed;

    const user = await getActiveUser();
    if (!user) return unauthorized;

    const { white, black } = parsed.data;
    const start = new MovesTreeNode();
    const nodes = new Set<MovesTreeNode>();
    const reached = new Map<string, Record<string, number>>();

    // Moves are shared by all users, so the lines are replayed here, and only
    // moves that lead to common positions are added
    for (const [color, { moves }] of Object.entries({ white, black })) {
        const positions = getPositions(moves);
        for (const { line, games, points } of moves) {
            const node = playUciLine(line, start);
            if (!node) return failed;
            const { games: total } = positions.get(
                getPositionKey(node.getFEN())
            )!;
            if (total < MIN_POSITION_GAMES) continue;

            node.getAllMoves().forEach((move) => nodes.add(move));
            const id = node.getMoveHash();
            reached.set(id, {
                ...reached.get(id),
                [`${color}Games`]: games,
                [`${color}Points`]: points,
            });
        }
    }

    try {
        await writeTransaction(async (run) => {
            // Writing to the user first locks it, so two tabs that save at
            // the same time don't mix their counts
            await run(
                `MATCH (u:User { id: $userId })
                SET u.gamesInfo = $info
                WITH u
                MATCH (u)-[old:REACHED]->(:Move)
                DELETE old`,
                {
                    userId: user.id,
                    info: JSON.stringify(GamesInfo.parse(parsed.data)),
                }
            );
            await writeMoves(run, [...nodes]);
            await run(
                `MATCH (u:User { id: $userId })
                UNWIND $reached AS move
                MATCH (m:Move { id: move.id })
                CREATE (u)-[r:REACHED]->(m)
                SET r = move.counts`,
                {
                    userId: user.id,
                    reached: [...reached].map(([id, counts]) => ({
                        id,
                        counts,
                    })),
                }
            );
        });
        return { success: true };
    } catch (e) {
        console.error("Saving game statistics failed:", e);
        return failed;
    }
};

/** The moves stay, as other users may have them in their lines. */
export const deleteGameStats = async (): ServerActionResponse<never> => {
    const user = await getActiveUser();
    if (!user) return unauthorized;

    try {
        await writeQuery(
            `MATCH (u:User { id: $userId })
            REMOVE u.gamesInfo
            WITH u
            MATCH (u)-[reached:REACHED]->(:Move)
            DELETE reached`,
            { userId: user.id }
        );
        return { success: true };
    } catch (e) {
        console.error("Deleting game statistics failed:", e);
        return {
            success: false,
            error: "Your games weren't removed. Try again.",
        };
    }
};
