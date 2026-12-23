"use server";

import { MovesTreeNode } from "@/components/utils/MovesTree";
import { playUciMove } from "@/components/utils/uci";
import { z } from "zod";
import { getActiveUser, isTestMode } from "../auth";
import { readQuery, writeQuery, writeTransaction } from "../neo4j";
import {
    CreateRepertoireArgs,
    IdSchema,
    LinesSchema,
    nicknameSchema,
    OwnedRepertoireData,
    PublicRepertoireData,
    RepertoireCreatedSchema,
    RepertoireEditDataSchema,
    RepertoireFieldArgs,
    RepertoireFromLinesArgs,
    RepertoireLinesSchema,
    SavedDrawings,
    SharedRepertoireData,
} from "../schema";
import { ROOT_ID, writeMoves } from "../server/moves";
import {
    DbGlobalRepertoire,
    DbRepertoire,
    DbRepertoires,
    RepertoireLines,
    ServerActionResponse,
} from "../types/backend-types";
import { RepertoireEditData } from "../types/types";
import { getBaseDbRepertoire, getTreeLeaves } from "../utils";

const unauthorized = { success: false, error: "Unauthorized" } as const;
const failed = {
    success: false,
    error: "Sorry. Something went wrong.",
} as const;

const PUBLIC_REPERTOIRES_LIMIT = 200;

// Every move has a single parent, so walking up from a leaf is linear. Starting
// at the root instead would walk every line of every user.
const LINE_TO_LEAF = `
    MATCH path = (leaf)<-[:IS_PARENT_OF*1..]-(:Move { id: $rootId })
    RETURN [move IN tail(reverse(nodes(path))) |
        move { .from, .to, .promotion }] AS line
`;

export const getRepertoires = async (): ServerActionResponse<DbRepertoires> => {
    const user = await getActiveUser();
    if (!user) return unauthorized;

    try {
        const [record] = await readQuery<{
            owned: unknown;
            public: unknown;
            shared: unknown;
        }>(
            `CALL () {
                MATCH (:User { id: $userId })-[:OWNS]->(r:Repertoire)
                WITH r ORDER BY toLower(r.name)
                RETURN collect(r {
                    .id, .name, .visibility, .color,
                    source: "owned",
                    hasAccess: [
                        (u:User)-[rel:HAS_EDIT_ACCESS|HAS_READONLY_ACCESS]->(r)
                        | {
                            nickname: u.nickname,
                            mode: CASE type(rel)
                                WHEN "HAS_EDIT_ACCESS" THEN "edit"
                                ELSE "readonly"
                            END
                        }
                    ]
                }) AS owned
            }
            CALL () {
                MATCH (owner:User)-[:OWNS]->
                    (r:Repertoire { visibility: "public" })
                WITH r, owner ORDER BY toLower(r.name)
                LIMIT ${PUBLIC_REPERTOIRES_LIMIT}
                RETURN collect(r {
                    .id, .name, .visibility, .color,
                    source: "public",
                    owner: owner { .id, .nickname }
                }) AS public
            }
            CALL () {
                MATCH (:User { id: $userId })
                    -[rel:HAS_EDIT_ACCESS|HAS_READONLY_ACCESS]->
                    (r:Repertoire)<-[:OWNS]-(owner:User)
                WITH r, rel, owner ORDER BY toLower(r.name)
                RETURN collect(r {
                    .id, .name, .visibility, .color,
                    source: "shared",
                    accessMode: CASE type(rel)
                        WHEN "HAS_EDIT_ACCESS" THEN "edit"
                        ELSE "readonly"
                    END,
                    owner: owner { .id, .nickname }
                }) AS shared
            }
            RETURN owned, public, shared`,
            { userId: user.id }
        );

        return {
            success: true,
            value: {
                owned: z.array(OwnedRepertoireData).parse(record.owned),
                public: z.array(PublicRepertoireData).parse(record.public),
                shared: z.array(SharedRepertoireData).parse(record.shared),
            },
        };
    } catch (e) {
        console.error("Loading repertoires failed:", e);
        return failed;
    }
};

/** Lines from all repertoires the user owns, for each color. */
export const getGlobalRepertoire =
    async (): ServerActionResponse<DbGlobalRepertoire> => {
        const user = await getActiveUser();
        if (!user) return unauthorized;

        try {
            const records = await readQuery<{
                color: "white" | "black";
                lines: unknown;
            }>(
                `MATCH (:User { id: $userId })-[:OWNS]->(r:Repertoire)
                    -[:LEAF]->(leaf:Move)
                WITH DISTINCT r.color AS color, leaf
                CALL (leaf) { ${LINE_TO_LEAF} }
                RETURN color, collect(line) AS lines`,
                { userId: user.id, rootId: ROOT_ID }
            );

            const linesFor = (color: "white" | "black") =>
                LinesSchema.parse(
                    records.find((record) => record.color === color)?.lines ??
                        []
                );

            return {
                success: true,
                value: { white: linesFor("white"), black: linesFor("black") },
            };
        } catch (e) {
            console.error("Loading puzzles failed:", e);
            return failed;
        }
    };

/** Every repertoire the user owns, with its lines. */
export const getOwnedLines = async (): ServerActionResponse<
    RepertoireLines[]
> => {
    const user = await getActiveUser();
    if (!user) return unauthorized;

    try {
        const records = await readQuery(
            `MATCH (:User { id: $userId })-[:OWNS]->(r:Repertoire)
            CALL (r) {
                MATCH (r)-[:LEAF]->(leaf:Move)
                CALL (leaf) { ${LINE_TO_LEAF} }
                RETURN collect(line) AS lines
            }
            RETURN r.id AS id, r.name AS name,
                coalesce(r.color, "white") AS color, lines
            ORDER BY toLower(r.name)`,
            { userId: user.id, rootId: ROOT_ID }
        );

        return {
            success: true,
            value: z.array(RepertoireLinesSchema).parse(records),
        };
    } catch (e) {
        console.error("Loading lines failed:", e);
        return failed;
    }
};

export const getRepertoire = async (
    id: string
): ServerActionResponse<DbRepertoire> => {
    if (isTestMode()) {
        return {
            success: true,
            value: { ...getBaseDbRepertoire("white"), canEdit: true },
        };
    }

    const parsedId = IdSchema.safeParse(id);
    if (!parsedId.success) return { success: false, error: "No record." };

    const user = await getActiveUser();
    if (!user) return unauthorized;

    try {
        const [record] = await readQuery<
            Omit<DbRepertoire, "paths" | "drawings"> & {
                lines: unknown;
                drawings: unknown;
            }
        >(
            `MATCH (r:Repertoire { id: $repertoireId })
            OPTIONAL MATCH (:User { id: $userId })
                -[rel:OWNS|HAS_READONLY_ACCESS|HAS_EDIT_ACCESS]->(r)
            WITH r, collect(type(rel)) AS access
            WHERE r.visibility = "public" OR size(access) > 0
            CALL (r) {
                MATCH (r)-[:LEAF]->(leaf:Move)
                CALL (leaf) { ${LINE_TO_LEAF} }
                RETURN collect(line) AS lines
            }
            RETURN
                lines,
                [(r)-[:HAS_DRAWING]->(d:Drawing) |
                    d { .positionKey, .shapes }] AS drawings,
                r.name AS name,
                r.timeControls AS timeControls,
                r.ratings AS ratings,
                r.depth AS depth,
                coalesce(r.color, "white") AS color,
                any(a IN access
                    WHERE a IN ["OWNS", "HAS_EDIT_ACCESS"]) AS canEdit`,
            { repertoireId: parsedId.data, userId: user.id, rootId: ROOT_ID }
        );

        if (!record) return { success: false, error: "No record." };

        const { lines, drawings, ...repertoire } = record;

        return {
            success: true,
            value: {
                ...repertoire,
                paths: LinesSchema.parse(lines),
                drawings: Object.fromEntries(
                    SavedDrawings.parse(drawings).map(
                        ({ positionKey, shapes }) => [positionKey, shapes]
                    )
                ),
            },
        };
    } catch (e) {
        console.error("Loading a repertoire failed:", e);
        return failed;
    }
};

const CREATE_REPERTOIRE = `
    MATCH (u:User { id: $userId })
    CREATE (u)-[:OWNS]->(r:Repertoire {
        id: $id,
        name: $name,
        color: $color,
        depth: $depth,
        timeControls: $timeControls,
        ratings: $ratings,
        visibility: "private"
    })
    RETURN r.id AS id, r.name AS name
`;

const getNewRepertoire = (
    { name, color }: z.infer<typeof CreateRepertoireArgs>,
    userId: string
) => {
    const { timeControls, ratings, depth } = getBaseDbRepertoire(color);
    const id = crypto.randomUUID();
    return { id, userId, name, color, timeControls, ratings, depth };
};

export const createRepertoire = async (
    name: string,
    color: "white" | "black"
): ServerActionResponse<z.infer<typeof RepertoireCreatedSchema>> => {
    const parsed = CreateRepertoireArgs.safeParse({ name, color });
    if (!parsed.success) return { success: false, error: "Invalid name." };

    const user = await getActiveUser();
    if (!user) return unauthorized;

    try {
        const [repertoire] = await writeQuery<{ id: string; name: string }>(
            CREATE_REPERTOIRE,
            getNewRepertoire(parsed.data, user.id)
        );

        return {
            success: true,
            value: RepertoireCreatedSchema.parse(repertoire),
        };
    } catch (e) {
        console.error("Creating a repertoire failed:", e);
        return failed;
    }
};

/** Creates a repertoire that already has lines, given as UCI moves. */
export const createRepertoireFromLines = async (
    args: z.infer<typeof RepertoireFromLinesArgs>
): ServerActionResponse<z.infer<typeof RepertoireCreatedSchema>> => {
    const parsed = RepertoireFromLinesArgs.safeParse(args);
    if (!parsed.success) return failed;

    const user = await getActiveUser();
    if (!user) return unauthorized;

    // Replayed here, as moves are shared between everyone's repertoires
    const root = new MovesTreeNode();
    const nodes = new Set<MovesTreeNode>();
    for (const line of parsed.data.lines) {
        let node = root;
        for (const uci of line) {
            const played = playUciMove(node, uci);
            if (!played) return failed;
            node = played.node;
            nodes.add(node);
        }
    }

    try {
        const repertoire = await writeTransaction(async (run) => {
            const params = getNewRepertoire(parsed.data, user.id);
            const [created] = await run(CREATE_REPERTOIRE, params);
            await writeMoves(run, [...nodes]);
            await run(
                `MATCH (r:Repertoire { id: $id })
                UNWIND $leafIds AS leafId
                MATCH (leaf:Move { id: leafId })
                MERGE (r)-[:LEAF]->(leaf)`,
                {
                    id: params.id,
                    leafIds: getTreeLeaves(root).map((leaf) =>
                        leaf.getMoveHash()
                    ),
                }
            );
            return created;
        });

        return {
            success: true,
            value: RepertoireCreatedSchema.parse(repertoire),
        };
    } catch (e) {
        console.error("Creating a repertoire from lines failed:", e);
        return failed;
    }
};

export const deleteRepertoire = async (
    id: string
): ServerActionResponse<never> => {
    const user = await getActiveUser();
    if (!user) return unauthorized;

    try {
        await writeQuery(
            `MATCH (:User { id: $userId })-[:OWNS]->(r:Repertoire { id: $id })
            OPTIONAL MATCH (r)-[:HAS_DRAWING]->(d:Drawing)
            DETACH DELETE d, r`,
            { id: IdSchema.parse(id), userId: user.id }
        );
        return { success: true };
    } catch (e) {
        console.error("Deleting a repertoire failed:", e);
        return failed;
    }
};

export const updateRepertoireField = async (
    id: string,
    field: "timeControls" | "ratings" | "depth",
    value: string
): ServerActionResponse<never> => {
    const parsed = RepertoireFieldArgs.safeParse({ id, field, value });
    if (!parsed.success) return failed;

    const user = await getActiveUser();
    if (!user) return unauthorized;

    try {
        // The schema only lets known field names through to the query
        const updated = await writeQuery(
            `MATCH (:User { id: $userId })-[:OWNS]->(r:Repertoire { id: $id })
            SET r.${parsed.data.field} = $value
            RETURN r.id AS id`,
            { id: parsed.data.id, value: parsed.data.value, userId: user.id }
        );

        return updated.length > 0 ? { success: true } : failed;
    } catch (e) {
        console.error("Updating a repertoire failed:", e);
        return failed;
    }
};

export const checkUserExists = async (
    nickname: string
): ServerActionResponse<boolean> => {
    const user = await getActiveUser();
    if (!user) return unauthorized;

    const parsed = nicknameSchema.safeParse(nickname);
    if (!parsed.success) return { success: true, value: false };

    try {
        const found = await readQuery(
            `MATCH (u:User { nickname: $nickname }) RETURN u.id AS id`,
            { nickname: parsed.data }
        );
        return { success: true, value: found.length > 0 };
    } catch (e) {
        console.error("Looking up a user failed:", e);
        return failed;
    }
};

export const changeRepertoireSettings = async (
    data: RepertoireEditData,
    id: string
): ServerActionResponse<never> => {
    const parsed = RepertoireEditDataSchema.safeParse(data);
    const parsedId = IdSchema.safeParse(id);
    if (!parsed.success || !parsedId.success) {
        return { success: false, error: "Some of the settings are invalid." };
    }

    const user = await getActiveUser();
    if (!user) return unauthorized;

    const { hasAccess, ...settings } = parsed.data;
    const nicknamesWith = (wanted: "edit" | "readonly") =>
        hasAccess
            .filter(({ mode }) => mode === wanted)
            .map(({ nickname }) => nickname);

    try {
        return await writeTransaction(async (run) => {
            const updated = await run(
                `MATCH (:User { id: $userId })-[:OWNS]->
                    (r:Repertoire { id: $id })
                SET r += $settings
                WITH r
                OPTIONAL MATCH (:User)
                    -[old:HAS_EDIT_ACCESS|HAS_READONLY_ACCESS]->(r)
                DELETE old
                RETURN DISTINCT r.id AS id`,
                { id: parsedId.data, userId: user.id, settings }
            );

            if (updated.length === 0) {
                return {
                    success: false,
                    error: "Repertoire doesn't exist or you're unauthorized.",
                };
            }

            for (const [relation, nicknames] of [
                ["HAS_EDIT_ACCESS", nicknamesWith("edit")],
                ["HAS_READONLY_ACCESS", nicknamesWith("readonly")],
            ] as const) {
                await run(
                    `MATCH (r:Repertoire { id: $id })
                    MATCH (u:User)
                    WHERE u.nickname IN $nicknames AND u.id <> $userId
                    MERGE (u)-[:${relation}]->(r)`,
                    { id: parsedId.data, userId: user.id, nicknames }
                );
            }

            return { success: true };
        });
    } catch (e) {
        console.error("Changing repertoire settings failed:", e);
        return failed;
    }
};
