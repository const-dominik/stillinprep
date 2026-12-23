import "server-only";

import { writeQuery } from "../neo4j";
import { getAppUrl } from "../site";
import { sendMail } from "./mail";
import { createToken } from "./tokens";

/**
 * Replaces the user's verification token and emails the new one. Does nothing
 * for verified users, or when an email was sent less than a minute ago.
 */
export const sendVerificationEmail = async (userId: string) => {
    const { token, hash } = createToken();

    const [row] = await writeQuery<{ email: string }>(
        `MATCH (u:User { id: $userId })
        WHERE u.emailVerified IS NULL AND NOT EXISTS {
            MATCH (u)-[:HAS_TOKEN]->(recent:VerificationToken)
            WHERE recent.createdAt > datetime() - duration({ minutes: 1 })
        }
        OPTIONAL MATCH (u)-[:HAS_TOKEN]->(old:VerificationToken)
        DETACH DELETE old
        WITH DISTINCT u
        CREATE (u)-[:HAS_TOKEN]->(:VerificationToken {
            token: $hash,
            createdAt: datetime(),
            expires: datetime() + duration({ hours: 24 })
        })
        RETURN u.email AS email`,
        { userId, hash }
    );

    if (!row) return;

    await sendMail(
        row.email,
        "Verify your account",
        `Click here to verify your account: ${getAppUrl()}/register/verify/${token}`
    );
};
