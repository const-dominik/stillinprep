import "server-only";

import type { Adapter, AdapterUser } from "next-auth/adapters";
import { readQuery, writeQuery } from "../neo4j";

type UserRow = {
    user: { id: string; email: string; nickname?: string | null };
};

const USER_FIELDS = "u { .id, .email, .nickname } AS user";

const toAdapterUser = (row?: UserRow): AdapterUser | null =>
    row ? { ...row.user, emailVerified: null } : null;

/**
 * Sessions are JWTs, so Auth.js only needs to look up and create users and
 * link them to their Google/GitHub accounts. Password hashes never leave
 * the queries in this folder, and OAuth tokens aren't stored, as nothing uses
 * them.
 */
export const authAdapter: Adapter = {
    async createUser({ email }) {
        const id = crypto.randomUUID();
        const [row] = await writeQuery<UserRow>(
            `CREATE (u:User {
                id: $id,
                email: $email,
                emailVerified: datetime(),
                sessionVersion: 0
            })
            RETURN ${USER_FIELDS}`,
            { id, email: email.toLowerCase() }
        );
        return toAdapterUser(row)!;
    },

    async getUser(id) {
        const [row] = await readQuery<UserRow>(
            `MATCH (u:User { id: $id }) RETURN ${USER_FIELDS}`,
            { id }
        );
        return toAdapterUser(row);
    },

    async getUserByEmail(email) {
        const [row] = await readQuery<UserRow>(
            `MATCH (u:User { email: $email }) RETURN ${USER_FIELDS}`,
            { email: email.toLowerCase() }
        );
        return toAdapterUser(row);
    },

    async getUserByAccount({ provider, providerAccountId }) {
        const [row] = await readQuery<UserRow>(
            `MATCH (u:User)-[:HAS_ACCOUNT]->(:Account {
                provider: $provider,
                providerAccountId: $providerAccountId
            })
            RETURN ${USER_FIELDS}`,
            { provider, providerAccountId }
        );
        return toAdapterUser(row);
    },

    // Auth.js calls this to mark an email as verified after an OAuth sign-in.
    // createUser already does that, so there is nothing to change.
    async updateUser({ id }) {
        const user = await authAdapter.getUser!(id);
        if (!user) throw new Error("User doesn't exist.");
        return user;
    },

    async linkAccount({ userId, provider, providerAccountId, type }) {
        await writeQuery(
            `MATCH (u:User { id: $userId })
            MERGE (a:Account {
                provider: $provider,
                providerAccountId: $providerAccountId
            })
            SET a.type = $type
            MERGE (u)-[:HAS_ACCOUNT]->(a)`,
            { userId, provider, providerAccountId, type }
        );
    },
};
