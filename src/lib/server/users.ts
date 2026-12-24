import "server-only";

import bcrypt from "bcrypt";
import { readQuery } from "../neo4j";
import { LoginArgs } from "../schema";
import { SessionUser } from "../types/types";
import { isEmail } from "../validation";

type SessionUserRow = SessionUser & { sessionVersion: number };

const SESSION_FIELDS = `
    u.id AS id,
    u.email AS email,
    u.nickname AS nickname,
    u.password IS NOT NULL AS hasPassword,
    (u.password IS NULL OR u.emailVerified IS NOT NULL) AS isVerified,
    coalesce(u.sessionVersion, 0) AS sessionVersion
`;

export const findSessionUser = async (
    id: string
): Promise<SessionUserRow | null> => {
    const [row] = await readQuery<SessionUserRow>(
        `MATCH (u:User { id: $id }) RETURN ${SESSION_FIELDS}`,
        { id }
    );
    return row ?? null;
};

// Compared against when the account doesn't exist, so the response takes as
// long as it does for a wrong password.
const DUMMY_HASH =
    "$2b$10$CwTycUXWue0Thq9StjUM0uJ4u2Qy3y0u8mD1s6m1Yw0m1x5w9q6yW";

/** Returns the user, or null when the credentials don't match an account. */
export const verifyCredentials = async (
    identifier: string,
    password: string
): Promise<{ id: string; email: string } | null> => {
    const parsed = LoginArgs.safeParse({ identifier, password });
    if (!parsed.success) return null;

    const property = isEmail(identifier) ? "email" : "nickname";
    const [user] = await readQuery<{
        id: string;
        email: string;
        password: string | null;
    }>(
        `MATCH (u:User { ${property}: $identifier })
        RETURN u.id AS id, u.email AS email, u.password AS password`,
        { identifier: parsed.data.identifier }
    );

    const matches = await bcrypt.compare(
        password,
        user?.password ?? DUMMY_HASH
    );

    if (!user?.password || !matches) return null;

    return { id: user.id, email: user.email };
};
