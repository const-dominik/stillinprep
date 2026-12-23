import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({
    dir: "./",
});

const config: Config = {
    coverageProvider: "v8",
    modulePathIgnorePatterns: [
        "<rootDir>/__tests__/unit/utils.tsx",
        "<rootDir>/__tests__/test_providers.tsx",
        "<rootDir>/__tests__/jest.setup.ts",
        "<rootDir>/__tests__/e2e",
        "<rootDir>/__tests__/db",
    ],
    moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/src/$1",
        "^@auth/(.*)$": "<rootDir>/node_modules/@auth/$1",
    },
    setupFiles: ["<rootDir>/__tests__/jest.setup.ts"],
};

const setup = async () => ({
    ...(await createJestConfig(config)()),
    // Many packages only ship ES modules, which Jest has to compile
    transformIgnorePatterns: [],
    testEnvironment: "jest-fixed-jsdom",
});

export default setup;
