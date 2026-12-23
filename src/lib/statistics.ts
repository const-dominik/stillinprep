// Whoever has the code from one of these links can use it
const SECRET_LINK = /\/(forgot-password|register\/verify)\/[^/?#]+/g;

/** Hides the codes from emailed links in an address sent to Vercel. */
export const hideSecrets = <T extends { url: string }>(event: T): T => ({
    ...event,
    url: event.url.replace(SECRET_LINK, "/$1/[token]"),
});
