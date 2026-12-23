import "server-only";

import { MovesTreeNode } from "@/components/utils/MovesTree";
import { mergePathsIntoTree } from "@/components/utils/parseDbResponse";
import { z } from "zod";
import { readQuery } from "../neo4j";
import { LinesSchema } from "../schema";
import { RepertoirePreviews } from "../types/types";

const ROOT_ID = new MovesTreeNode().getMoveHash();

// Four moves each: enough to recognize an opening
const PREVIEW_LENGTH = 8;

const PreviewRecords = z.array(
    z.object({ id: z.string(), line: LinesSchema.element })
);

const getNotation = (moves: MovesTreeNode[]) =>
    moves
        .map((move) => {
            const san = move.getAlgebraicNotation();
            return move.player === "white" ? `${move.moveId}.${san}` : san;
        })
        .join(" ");

/**
 * The start of one line from each repertoire, for its picture in the list.
 * Doesn't check access, so only pass ids that the user can see. Never throws:
 * the list works without pictures.
 */
export const getRepertoirePreviews = async (
    ids: string[]
): Promise<RepertoirePreviews> => {
    if (ids.length === 0) return {};

    try {
        // Walks up from the leaf, because moves are shared between everyone's
        // repertoires
        const records = await readQuery(
            `UNWIND $ids AS id
            MATCH (r:Repertoire { id: id })
            CALL (r) {
                MATCH (r)-[:LEAF]->(leaf:Move)
                RETURN leaf ORDER BY leaf.id LIMIT 1
            }
            CALL (leaf) {
                MATCH path = (leaf)<-[:IS_PARENT_OF*1..]-(:Move { id: $rootId })
                RETURN [move IN tail(reverse(nodes(path))) |
                    move { .from, .to, .promotion }][..${PREVIEW_LENGTH}] AS line
                LIMIT 1
            }
            RETURN id, line`,
            { ids, rootId: ROOT_ID }
        );

        return Object.fromEntries(
            PreviewRecords.parse(records).map(({ id, line }) => {
                const [, lastMove] = mergePathsIntoTree([line]);
                return [
                    id,
                    {
                        fen: lastMove.getFEN().split(" ")[0],
                        moves: getNotation(lastMove.getAllMoves()),
                    },
                ];
            })
        );
    } catch (e) {
        console.error("Loading repertoire previews failed:", e);
        return {};
    }
};
