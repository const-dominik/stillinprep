import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
    testDir: "./__tests__/e2e",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "html",
    use: {
        baseURL: "http://localhost:8080",
        trace: "on-first-retry",
    },

    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
        },

        {
            name: "firefox",
            use: { ...devices["Desktop Firefox"] },
        },

        {
            name: "safari",
            use: { ...devices["Desktop Safari"] },
        },
    ],

    webServer: {
        command: "next dev -p 8080",
        // Skips the login, so no database is needed
        env: { TEST_ENV: "true" },
        url: "http://127.0.0.1:8080",
        reuseExistingServer: false,
    },
});
