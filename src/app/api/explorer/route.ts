import { getActiveUser, isTestMode } from "@/lib/auth";
import { ExplorerQuerySchema } from "@/lib/schema";
import { NextRequest, NextResponse } from "next/server";

const LICHESS_EXPLORER = "https://explorer.lichess.ovh";
const ONE_WEEK = 60 * 60 * 24 * 7;

const error = (message: string, status: number) =>
    NextResponse.json({ error: message }, { status });

/**
 * Opening statistics from Lichess. Their API needs a token, which has to stay
 * on the server, and results are cached to stay within its rate limits.
 */
export const GET = async (request: NextRequest) => {
    if (!isTestMode() && !(await getActiveUser())) {
        return error("Unauthorized", 401);
    }

    const parsed = ExplorerQuerySchema.safeParse(
        Object.fromEntries(request.nextUrl.searchParams)
    );
    if (!parsed.success) return error("Invalid query", 400);

    const { db, ...query } = parsed.data;
    const params = new URLSearchParams({
        fen: query.fen,
        moves: String(query.moves),
        topGames: "0",
    });

    if (db === "players") {
        params.set("variant", "standard");
        params.set("recentGames", "0");
        if (query.speeds) params.set("speeds", query.speeds);
        if (query.ratings) params.set("ratings", query.ratings);
    }

    const token = process.env.LICHESS_TOKEN;

    try {
        const response = await fetch(
            `${LICHESS_EXPLORER}/${db === "masters" ? "masters" : "lichess"}?${params}`,
            {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                next: { revalidate: ONE_WEEK },
                signal: AbortSignal.timeout(10_000),
            }
        );

        if (!response.ok) {
            console.error(`Lichess explorer returned ${response.status}`);
            return error(
                "Opening explorer is unavailable",
                response.status === 429 ? 429 : 502
            );
        }

        return NextResponse.json(await response.json(), {
            headers: { "Cache-Control": "private, max-age=86400" },
        });
    } catch (e) {
        console.error("Lichess explorer request failed:", e);
        return error("Opening explorer is unavailable", 502);
    }
};
