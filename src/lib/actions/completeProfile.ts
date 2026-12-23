"use server";

import { auth } from "../auth";
import { writeQuery } from "../neo4j";
import { nicknameSchema } from "../schema";
import { ServerActionResponse } from "../types/backend-types";

const errors = {
    parsing: "This nickname isn't valid.",
    taken: "Nickname is taken.",
    notSaved: "Couldn't save your nickname. Try again in a minute.",
};

/** Sets the nickname of the signed-in user, if they don't have one yet. */
export const completeProfile = async (
    nickname: string
): ServerActionResponse<never> => {
    const parsed = nicknameSchema.safeParse(nickname);
    if (!parsed.success) return { success: false, error: errors.parsing };

    const session = await auth();
    if (!session?.user) return { success: false, error: "Unauthorized" };

    try {
        const updated = await writeQuery(
            `MATCH (u:User { id: $id })
            WHERE u.nickname IS NULL
                AND NOT EXISTS { MATCH (:User { nickname: $nickname }) }
            SET u.nickname = $nickname
            RETURN u.id AS id`,
            { id: session.user.id, nickname: parsed.data }
        );

        if (updated.length === 0) {
            return { success: false, error: errors.taken };
        }

        return { success: true };
    } catch (e) {
        console.error("Completing profile failed:", e);
        return { success: false, error: errors.notSaved };
    }
};
