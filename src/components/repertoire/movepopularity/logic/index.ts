import { MovesTreeNode } from "@/components/utils/MovesTree";
import { avgRatingsToRatings } from "@/lib/lichess";
import {
    DbType,
    LichessPopularMove,
    MovePopualritySettings,
} from "@/lib/types/types";
import { fetchExplorer } from "../../repertoire-utils";

export const getPopularMoves = (
    dbType: DbType,
    settings: MovePopualritySettings,
    node: MovesTreeNode,
    signal?: AbortSignal
) =>
    fetchExplorer(
        {
            fen: node.getFEN(),
            database: dbType,
            speeds: settings.timeControls,
            moves: 6,
            ratings: settings.ratings.flatMap(
                (rating) => avgRatingsToRatings[rating]
            ),
        },
        signal
    );

export const calculateMoveStats = (
    move: LichessPopularMove,
    totalGames: number
) => {
    const totalGamesForMove = move.black + move.draws + move.white;
    const percentage = totalGames ? (totalGamesForMove / totalGames) * 100 : 0;
    return { totalGamesForMove, percentage };
};
