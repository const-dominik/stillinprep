import { LichessMovePopularityResponse } from "@/lib/schema";
import { ExplorerOptions, LichessResponse } from "@/lib/types/types";

export class ExplorerError extends Error {}

/** Opening statistics from Lichess, through our own API route. */
export const fetchExplorer = async (
    options: ExplorerOptions,
    signal?: AbortSignal
): Promise<LichessResponse> => {
    const params = new URLSearchParams({
        db: options.database ?? "players",
        fen: options.fen,
        moves: String(options.moves ?? 12),
    });

    if (options.speeds?.length) params.set("speeds", options.speeds.join(","));
    if (options.ratings?.length) {
        params.set("ratings", options.ratings.join(","));
    }

    const response = await fetch(`/api/explorer?${params}`, { signal });
    if (!response.ok) {
        throw new ExplorerError(`Opening explorer returned ${response.status}`);
    }

    return LichessMovePopularityResponse.parse(await response.json());
};
