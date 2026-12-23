"use client";

import {
    GamePosition,
    getPositions,
} from "@/components/repertoire/your-games/logic/gamePositions";
import { GameStats, Player } from "@/lib/types/types";
import { createContext, ReactNode, useContext, useMemo, useState } from "react";

const GameStatsContext = createContext<{
    stats: GameStats | null;
    positions: Record<Player, Map<string, GamePosition>> | null;
    setStats: (stats: GameStats | null) => void;
}>({ stats: null, positions: null, setStats: () => {} });

// The browser's back button shows a page again with the data it was loaded
// with. This is what was saved or removed since then, if anything.
let changedHere: { stats: GameStats | null } | null = null;

/** What the signed-in user played in their own games, on any repertoire. */
export const GameStatsProvider = ({
    children,
    saved,
}: {
    children: ReactNode;
    saved: GameStats | null;
}) => {
    const [stats, setStats] = useState(() =>
        changedHere ? changedHere.stats : saved
    );

    const value = useMemo(
        () => ({
            stats,
            positions: stats && {
                white: getPositions(stats.white.moves),
                black: getPositions(stats.black.moves),
            },
            setStats: (changed: GameStats | null) => {
                changedHere = { stats: changed };
                setStats(changed);
            },
        }),
        [stats]
    );

    return <GameStatsContext value={value}>{children}</GameStatsContext>;
};

export const useGameStats = () => useContext(GameStatsContext);
