import { readQuery } from "@/lib/neo4j";
import { deleteOldStats } from "@/lib/server/explorer";
import { NextRequest, NextResponse } from "next/server";

/** Runs daily, as the hosted database gets paused when nobody uses it. */
export const GET = async (request: NextRequest) => {
    const secret = process.env.CRON_SECRET;

    if (
        !secret ||
        request.headers.get("authorization") !== `Bearer ${secret}`
    ) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        await readQuery("MATCH (r:Repertoire) RETURN count(r) AS count");
        await deleteOldStats();
        return NextResponse.json({ success: true });
    } catch (e) {
        console.error("Database healthcheck failed:", e);
        return NextResponse.json({ success: false }, { status: 500 });
    }
};
