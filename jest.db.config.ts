import type { Config } from "jest";
import nextJest from "next/jest.js";

// Runs the server actions against a real, disposable database:
// docker run -p 7687:7687 -e NEO4J_AUTH=neo4j/testpassword neo4j:5-community
const config: Config = {
    testEnvironment: "node",
    testMatch: ["<rootDir>/__tests__/db/**/*.test.ts"],
    moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
};

const setup = async () => ({
    ...(await nextJest({ dir: "./" })(config)()),
    transformIgnorePatterns: ["/node_modules/(?!(next-auth|@auth|@noble)/)"],
});

export default setup;
