// Creates the constraints and indexes the app relies on. Safe to run again.
// Usage: npm run db:setup
import neo4j from "neo4j-driver";

const { NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD, NEO4J_DATABASE } =
    process.env;

const statements = [
    "CREATE CONSTRAINT user_id IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE",
    "CREATE CONSTRAINT user_email IF NOT EXISTS FOR (u:User) REQUIRE u.email IS UNIQUE",
    "CREATE CONSTRAINT user_nickname IF NOT EXISTS FOR (u:User) REQUIRE u.nickname IS UNIQUE",
    "CREATE CONSTRAINT account_provider IF NOT EXISTS FOR (a:Account) REQUIRE (a.provider, a.providerAccountId) IS UNIQUE",
    "CREATE CONSTRAINT repertoire_id IF NOT EXISTS FOR (r:Repertoire) REQUIRE r.id IS UNIQUE",
    "CREATE CONSTRAINT move_id IF NOT EXISTS FOR (m:Move) REQUIRE m.id IS UNIQUE",
    "CREATE CONSTRAINT verification_token IF NOT EXISTS FOR (t:VerificationToken) REQUIRE t.token IS UNIQUE",
    "CREATE CONSTRAINT password_reset_token IF NOT EXISTS FOR (t:PasswordResetToken) REQUIRE t.token IS UNIQUE",
    "CREATE CONSTRAINT explorer_position IF NOT EXISTS FOR (p:ExplorerPosition) REQUIRE p.key IS UNIQUE",
    "CREATE INDEX repertoire_visibility IF NOT EXISTS FOR (r:Repertoire) ON (r.visibility)",
];

const driver = neo4j.driver(
    NEO4J_URI,
    neo4j.auth.basic(NEO4J_USERNAME, NEO4J_PASSWORD)
);

const run = (query, params = {}) =>
    driver.executeQuery(query, params, {
        database: NEO4J_DATABASE || undefined,
    });

// The previous login adapter created plain indexes on some of these properties.
// Neo4j refuses to add a uniqueness constraint until such an index is gone.
const findBlockingIndexes = async (statement) => {
    const [, label, property] =
        statement.match(/FOR \(\w+:(\w+)\) REQUIRE \w+\.(\w+) IS UNIQUE/) ?? [];
    if (!label) return [];

    const { records } = await run(
        `SHOW INDEXES YIELD name, type, labelsOrTypes, properties, owningConstraint
        WHERE type = "RANGE" AND owningConstraint IS NULL
            AND labelsOrTypes = [$label] AND properties = [$property]
        RETURN name`,
        { label, property }
    );
    return records.map((record) => ({
        name: `\`${record.get("name").replaceAll("`", "``")}\``,
        label,
        property,
    }));
};

const applyStatement = async (statement) => {
    const replaced = await findBlockingIndexes(statement);
    for (const { name } of replaced) await run(`DROP INDEX ${name} IF EXISTS`);

    try {
        await run(statement);
    } catch (e) {
        // For example duplicate values: put the old index back.
        for (const { name, label, property } of replaced) {
            await run(
                `CREATE INDEX ${name} IF NOT EXISTS FOR (n:${label}) ON (n.${property})`
            );
        }
        throw e;
    }
    return replaced.length > 0;
};

let failures = 0;

for (const statement of statements) {
    const name = statement.split(" ")[2];
    try {
        const replaced = await applyStatement(statement);
        console.log(
            `ok      ${name}${replaced ? " (replaced old index)" : ""}`
        );
    } catch (e) {
        failures++;
        console.error(`failed  ${name}: ${e.message}`);
    }
}

await driver.close();
process.exitCode = failures ? 1 : 0;
