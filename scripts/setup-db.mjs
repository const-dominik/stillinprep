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
    "CREATE INDEX repertoire_visibility IF NOT EXISTS FOR (r:Repertoire) ON (r.visibility)",
];

const driver = neo4j.driver(
    NEO4J_URI,
    neo4j.auth.basic(NEO4J_USERNAME, NEO4J_PASSWORD)
);

let failures = 0;

for (const statement of statements) {
    const name = statement.split(" ")[2];
    try {
        await driver.executeQuery(
            statement,
            {},
            { database: NEO4J_DATABASE || undefined }
        );
        console.log(`ok      ${name}`);
    } catch (e) {
        failures++;
        console.error(`failed  ${name}: ${e.message}`);
    }
}

await driver.close();
process.exitCode = failures ? 1 : 0;
