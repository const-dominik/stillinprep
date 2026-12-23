import "server-only";

import { createHash, randomBytes } from "crypto";

/**
 * Tokens sent by email are stored hashed, so a leaked database doesn't let
 * anyone verify accounts or reset passwords.
 */
export const hashToken = (token: string) =>
    createHash("sha256").update(token).digest("hex");

export const createToken = () => {
    const token = randomBytes(32).toString("hex");
    return { token, hash: hashToken(token) };
};
