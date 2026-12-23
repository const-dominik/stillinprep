"use server";

import bcrypt from "bcrypt";
import { auth } from "../auth";
import { readQuery, writeQuery, writeTransaction } from "../neo4j";
import { RegisterSchema, TokenSchema } from "../schema";
import { hashToken } from "../server/tokens";
import { sendVerificationEmail } from "../server/verification";
import { ServerActionResponse } from "../types/backend-types";
import { RegistrationData } from "../types/types";

const errors = {
    notVerified: "Couldn't check this link. Open it again in a minute.",
    notSent: "Couldn't send the email. Try again in a minute.",
    notCreated: "Couldn't finish creating your account. Try again in a minute.",
    doesntExist:
        "This link is invalid or was already used. If your account isn't verified, log in to get a new one.",
    expired: "This link has expired. We've sent you a new one.",
    parsing: "Some of the details are invalid.",
    nickTaken: "Nickname already exists.",
};

const successes = {
    sent: "If this email isn't registered, we'll send a verification link shortly.",
};

export const verifyEmail = async (
    token: string
): ServerActionResponse<never> => {
    const parsed = TokenSchema.safeParse(token);
    if (!parsed.success) {
        return { success: false, error: errors.doesntExist };
    }

    const hash = hashToken(parsed.data);

    try {
        const verified = await writeQuery(
            `MATCH (u:User)-[:HAS_TOKEN]->(t:VerificationToken { token: $hash })
            WHERE t.expires > datetime()
            SET u.emailVerified = datetime()
            DETACH DELETE t
            RETURN u.id AS id`,
            { hash }
        );

        if (verified.length > 0) return { success: true };

        const [expired] = await readQuery<{ id: string }>(
            `MATCH (u:User)-[:HAS_TOKEN]->(:VerificationToken { token: $hash })
            RETURN u.id AS id`,
            { hash }
        );

        if (!expired) return { success: false, error: errors.doesntExist };

        await sendVerificationEmail(expired.id);
        return { success: false, error: errors.expired };
    } catch (e) {
        console.error("Email verification failed:", e);
        return { success: false, error: errors.notVerified };
    }
};

/** Sends the signed-in user a new verification link. */
export const resendVerificationEmail =
    async (): ServerActionResponse<never> => {
        const session = await auth();
        if (!session?.user) return { success: false, error: "Unauthorized" };

        try {
            await sendVerificationEmail(session.user.id);
            return { success: true };
        } catch (e) {
            console.error("Sending verification email failed:", e);
            return { success: false, error: errors.notSent };
        }
    };

export const registerUser = async (
    formData: RegistrationData
): ServerActionResponse<never> => {
    const parsed = RegisterSchema.safeParse(formData);
    if (!parsed.success) return { success: false, error: errors.parsing };

    const { nickname, password, email } = parsed.data;
    const id = crypto.randomUUID();

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const outcome = await writeTransaction(async (run) => {
            const [taken] = await run<{ nickname: boolean; email: boolean }>(
                `OPTIONAL MATCH (sameNick:User { nickname: $nickname })
                WHERE sameNick.email <> $email
                    OR sameNick.password IS NULL
                    OR sameNick.emailVerified IS NOT NULL
                WITH count(sameNick) > 0 AS nickname
                OPTIONAL MATCH (sameEmail:User { email: $email })
                WHERE sameEmail.password IS NULL
                    OR sameEmail.emailVerified IS NOT NULL
                RETURN nickname, count(sameEmail) > 0 AS email`,
                { nickname, email }
            );

            // Checked first, so the answer doesn't depend on the email
            if (taken.nickname) return "nicknameTaken";
            if (taken.email) return "emailTaken";

            // Only password accounts that were never verified can be replaced.
            // Google and GitHub accounts have no password and must survive.
            await run(
                `MATCH (u:User { email: $email })
                WHERE u.password IS NOT NULL AND u.emailVerified IS NULL
                OPTIONAL MATCH (u)-[:HAS_TOKEN|HAS_PASSWORD_RESET]->(t)
                DETACH DELETE t, u`,
                { email }
            );

            await run(
                `CREATE (:User {
                    id: $id,
                    email: $email,
                    nickname: $nickname,
                    password: $hashedPassword,
                    sessionVersion: 0
                })`,
                { id, email, nickname, hashedPassword }
            );

            return "created";
        });

        if (outcome === "nicknameTaken") {
            return { success: false, error: errors.nickTaken };
        }

        if (outcome === "created") await sendVerificationEmail(id);

        // The same answer either way, so nobody can check who has an account
        return { success: true, message: successes.sent };
    } catch (e) {
        console.error("Registration failed:", e);
        return { success: false, error: errors.notCreated };
    }
};
