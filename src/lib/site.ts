export const SITE_NAME = "Still in Prep";

export const SITE_DESCRIPTION =
    "Build a chess opening repertoire, find its gaps with Stockfish and Lichess data, and drill it with spaced repetition.";

/** Public address of the app, without a trailing slash. */
export const getAppUrl = () => {
    const url =
        process.env.APP_URL ||
        (process.env.VERCEL_PROJECT_PRODUCTION_URL &&
            `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
        "http://localhost:3000";

    return url.replace(/\/+$/, "");
};
