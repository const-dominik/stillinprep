import { hideSecrets } from "@/lib/statistics";

const hide = (path: string) =>
    hideSecrets({ type: "pageview", url: `https://example.com${path}` });

it.each([
    ["/forgot-password/abc123", "/forgot-password/[token]"],
    [
        "/register/verify/a-b_c?from=mail#top",
        "/register/verify/[token]?from=mail#top",
    ],
    ["/forgot-password", "/forgot-password"],
    ["/register/verify", "/register/verify"],
    ["/repertoire/abc123", "/repertoire/abc123"],
])("sends %s as %s", (path, sent) => {
    expect(hide(path)).toEqual({
        type: "pageview",
        url: `https://example.com${sent}`,
    });
});
