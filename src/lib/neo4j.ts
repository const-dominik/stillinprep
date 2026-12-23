import "server-only";

import neo4j, {
    type Driver,
    type EagerResult,
    type ManagedTransaction,
    type RecordShape,
} from "neo4j-driver";

type Params = Record<string, unknown>;

const globalForNeo4j = globalThis as typeof globalThis & {
    neo4jDriver?: Driver;
};

// Created on first use, so building the app or importing a server action in
// a test doesn't need database credentials. Kept on globalThis, so hot reloads
// don't open a new connection pool each time.
const getDriver = (): Driver => {
    if (globalForNeo4j.neo4jDriver) return globalForNeo4j.neo4jDriver;

    const { NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD } = process.env;

    if (!NEO4J_URI || !NEO4J_USERNAME || !NEO4J_PASSWORD) {
        throw new Error(
            "NEO4J_URI, NEO4J_USERNAME and NEO4J_PASSWORD have to be set."
        );
    }

    globalForNeo4j.neo4jDriver = neo4j.driver(
        NEO4J_URI,
        neo4j.auth.basic(NEO4J_USERNAME, NEO4J_PASSWORD),
        { disableLosslessIntegers: true }
    );

    return globalForNeo4j.neo4jDriver;
};

const database = process.env.NEO4J_DATABASE || undefined;

export const readQuery = async <T extends RecordShape>(
    query: string,
    params: Params = {}
): Promise<T[]> => {
    const { records } = await getDriver().executeQuery<EagerResult<T>>(
        query,
        params,
        {
            database,
            routing: neo4j.routing.READ,
        }
    );

    return records.map((record) => record.toObject());
};

export const writeQuery = async <T extends RecordShape>(
    query: string,
    params: Params = {}
): Promise<T[]> => {
    const { records } = await getDriver().executeQuery<EagerResult<T>>(
        query,
        params,
        {
            database,
        }
    );

    return records.map((record) => record.toObject());
};

export const writeTransaction = async <T>(
    work: (
        run: <R extends RecordShape>(
            query: string,
            params?: Params
        ) => Promise<R[]>
    ) => Promise<T>
): Promise<T> => {
    const session = getDriver().session({ database });

    try {
        return await session.executeWrite((tx: ManagedTransaction) =>
            work(async <R extends RecordShape>(query: string, params = {}) => {
                const { records } = await tx.run<R>(query, params);
                return records.map((record) => record.toObject());
            })
        );
    } finally {
        await session.close();
    }
};
