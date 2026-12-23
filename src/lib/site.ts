export const SITE_NAME = "Still in Prep";

export const SITE_DESCRIPTION =
    "Build a chess opening repertoire, find its gaps with Stockfish and Lichess data, and drill it with spaced repetition.";

/** Where the public site lives. Without www it only redirects here. */
export const SITE_URL = "https://www.stillinprep.com";

/** Address of this copy of the app, without a trailing slash. */
export const getAppUrl = () => {
    // Links, previews and search engines should all use the real domain, and
    // not the vercel.app address of the same deployment
    if (process.env.VERCEL_ENV === "production") return SITE_URL;

    const url =
        process.env.APP_URL ||
        (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`) ||
        "http://localhost:3000";

    return url.replace(/\/+$/, "");
};
