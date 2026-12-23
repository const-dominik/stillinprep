import { getActiveUser, isTestMode } from "@/lib/auth";
import { ExplorerQuerySchema } from "@/lib/schema";
import { getExplorerStats, RateLimitError } from "@/lib/server/explorer";
import { NextRequest, NextResponse } from "next/server";

const error = (message: string, status: number) =>
    NextResponse.json({ error: message }, { status });

/**
 * Opening statistics from Lichess. Their API needs a token, which has to stay
 * on the server.
 */
export const GET = async (request: NextRequest) => {
    if (!isTestMode() && !(await getActiveUser())) {
        return error("Unauthorized", 401);
    }

    const parsed = ExplorerQuerySchema.safeParse(
        Object.fromEntries(request.nextUrl.searchParams)
    );
    if (!parsed.success) return error("Invalid query", 400);

    try {
        return NextResponse.json(await getExplorerStats(parsed.data), {
            headers: { "Cache-Control": "private, max-age=86400" },
        });
    } catch (e) {
        console.error("Loading opening statistics failed:", e);
        return error(
            "Opening explorer is unavailable",
            e instanceof RateLimitError ? 429 : 502
        );
    }
};
