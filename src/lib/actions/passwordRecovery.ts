"use server";

import bcrypt from "bcrypt";
import { writeQuery } from "../neo4j";
import { ChangePasswordArgs, identifierSchema } from "../schema";
import { sendMail } from "../server/mail";
import { createToken, hashToken } from "../server/tokens";
import { getAppUrl } from "../site";
import { ServerActionResponse } from "../types/backend-types";
import { isEmail } from "../validation";

const errors = {
    parse: "Wrong arguments.",
    notSent: "Couldn't send the reset link. Try again in a minute.",
    notChanged: "Couldn't change your password. Try again in a minute.",
    invalidToken: "Token invalid or expired. Reset again.",
};

const successes = {
    sent: "If this account exists, we've sent it an email with a reset link.",
    changed: "Your password has been changed.",
};

export const resetPassword = async (
    identifier: string
): ServerActionResponse<never> => {
    const parsed = identifierSchema.safeParse(identifier);
    if (!parsed.success) return { success: false, error: errors.parse };

    const property = isEmail(parsed.data) ? "email" : "nickname";
    const { token, hash } = createToken();

    try {
        const [user] = await writeQuery<{ email: string }>(
            `MATCH (u:User { ${property}: $identifier })
            WHERE u.password IS NOT NULL AND NOT EXISTS {
                MATCH (u)-[:HAS_PASSWORD_RESET]->(recent:PasswordResetToken)
                WHERE recent.createdAt > datetime() - duration({ minutes: 1 })
            }
            OPTIONAL MATCH (u)-[:HAS_PASSWORD_RESET]->(old:PasswordResetToken)
            DETACH DELETE old
            WITH DISTINCT u
            CREATE (u)-[:HAS_PASSWORD_RESET]->(:PasswordResetToken {
                token: $hash,
                createdAt: datetime(),
                expires: datetime() + duration({ minutes: 30 })
            })
            RETURN u.email AS email`,
            { identifier: parsed.data, hash }
        );

        if (user) {
            await sendMail(
                user.email,
                "Password reset request",
                `Click here to reset your password: ${getAppUrl()}/forgot-password/${token}`
            );
        }

        return { success: true, message: successes.sent };
    } catch (e) {
        console.error("Password reset failed:", e);
        return { success: false, error: errors.notSent };
    }
};

export const changePassword = async (
    token: string,
    newPassword: string
): ServerActionResponse<never> => {
    const parsed = ChangePasswordArgs.safeParse({ token, newPassword });
    if (!parsed.success) return { success: false, error: errors.parse };

    try {
        const hashedPassword = await bcrypt.hash(parsed.data.newPassword, 10);

        // Raising sessionVersion signs the user out everywhere. The link was
        // emailed to them, so using it also proves the address is theirs.
        const changed = await writeQuery(
            `MATCH (u:User)-[:HAS_PASSWORD_RESET]->
                (t:PasswordResetToken { token: $hash })
            WHERE t.expires > datetime()
            SET u.password = $hashedPassword,
                u.sessionVersion = coalesce(u.sessionVersion, 0) + 1,
                u.emailVerified = coalesce(u.emailVerified, datetime())
            DETACH DELETE t
            RETURN u.id AS id`,
            { hash: hashToken(parsed.data.token), hashedPassword }
        );

        if (changed.length === 0) {
            return { success: false, error: errors.invalidToken };
        }

        return { success: true, message: successes.changed };
    } catch (e) {
        console.error("Changing password failed:", e);
        return { success: false, error: errors.notChanged };
    }
};
