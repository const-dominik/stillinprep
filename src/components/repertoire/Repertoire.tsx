"use client";

import Chessboard from "@/components/repertoire/chessboard/Chessboard";
import MoveHistory from "@/components/repertoire/history/MoveHistory";
import MovePopularity from "@/components/repertoire/movepopularity/MovePopularity";
import ScoreMeter from "@/components/repertoire/scoremeter/ScoreMeter";
import StockfishAnalysis from "@/components/repertoire/stockfish/StockfishAnalysis";
import { ConfirmProvider } from "@/lib/context/confirm/ConfirmContext";

import { PositionProvider } from "@/lib/context/current-position/PositionContext";
import { DrawingsProvider } from "@/lib/context/drawings/DrawingsContext";
import { GameStatsProvider } from "@/lib/context/game-stats/GameStatsContext";
import {
    RepertoireProvider,
    useRepertoire,
} from "@/lib/context/repertoire/RepertoireContext";
import { SavedMovesProvider } from "@/lib/context/saved-moves/SavedMovesContext";
import { StockfishProvider } from "@/lib/context/stockfish/StockfishContext";
import { DbRepertoire } from "@/lib/types/backend-types";
import { GameStats, MovePopualritySettings } from "@/lib/types/types";
import { useState } from "react";
import { MoveHintProvider } from "../board/MoveHint";
import AppHeader from "../ui/AppHeader";
import styles from "./Repertoire.module.scss";
import HolesAnalysis from "./analysis/HolesAnalysis";
import YourGames from "./your-games/YourGames";

const RepertoireWithProviders = ({
    repertoireId,
    repertoireData,
    isPublic = false,
    gameStats = null,
}: {
    repertoireId: string;
    repertoireData: DbRepertoire;
    isPublic?: boolean;
    gameStats?: GameStats | null;
}) => {
    return (
        <ConfirmProvider>
            <RepertoireProvider
                repertoireData={repertoireData}
                repertoireId={repertoireId}
            >
                <GameStatsProvider saved={gameStats}>
                    <PositionProvider>
                        <StockfishProvider>
                            <MoveHintProvider>
                                <DrawingsProvider>
                                    <SavedMovesProvider>
                                        <Repertoire
                                            name={repertoireData.name}
                                            isPublic={isPublic}
                                        />
                                    </SavedMovesProvider>
                                </DrawingsProvider>
                            </MoveHintProvider>
                        </StockfishProvider>
                    </PositionProvider>
                </GameStatsProvider>
            </RepertoireProvider>
        </ConfirmProvider>
    );
};

const Repertoire = ({
    name,
    isPublic,
}: {
    name?: string;
    isPublic?: boolean;
}) => {
    const { timeControls, ratings, color } = useRepertoire();

    const [settings, setSettings] = useState<MovePopualritySettings>({
        timeControls,
        ratings,
    });

    return (
        <>
            <AppHeader
                section="repertoires"
                overBoard
                title={
                    name ||
                    (color === "white"
                        ? "White repertoire"
                        : "Black repertoire")
                }
            />
            {isPublic && (
                <p className={styles["public-info"]}>
                    You can only view this repertoire. Try any move or drawing
                    you like, but it won&apos;t be saved.
                </p>
            )}
            <main className={styles.layout}>
                <div className={styles.stage}>
                    <ScoreMeter />
                    <Chessboard />
                </div>
                <div className={styles["repertoire-side"]}>
                    <HolesAnalysis settings={settings} />
                    <MoveHistory mode="regular" />
                </div>
                <div className={styles["research-side"]}>
                    <StockfishAnalysis />
                    <MovePopularity
                        settings={settings}
                        setSettings={setSettings}
                    />
                    <YourGames />
                </div>
            </main>
        </>
    );
};

export default RepertoireWithProviders;
