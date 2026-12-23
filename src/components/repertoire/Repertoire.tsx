"use client";

import Chessboard from "@/components/repertoire/chessboard/Chessboard";
import MoveHistory from "@/components/repertoire/history/MoveHistory";
import MovePopularity from "@/components/repertoire/movepopularity/MovePopularity";
import ScoreMeter from "@/components/repertoire/scoremeter/ScoreMeter";
import StockfishAnalysis from "@/components/repertoire/stockfish/StockfishAnalysis";
import { ConfirmProvider } from "@/lib/context/confirm/ConfirmContext";

import { PositionProvider } from "@/lib/context/current-position/PositionContext";
import { DrawingsProvider } from "@/lib/context/drawings/DrawingsContext";
import {
    RepertoireProvider,
    useRepertoire,
} from "@/lib/context/repertoire/RepertoireContext";
import { StockfishProvider } from "@/lib/context/stockfish/StockfishContext";
import { DbRepertoire } from "@/lib/types/backend-types";
import { MovePopualritySettings } from "@/lib/types/types";
import { useState } from "react";
import { MoveHintProvider, useShowReply } from "../board/MoveHint";
import AppHeader from "../ui/AppHeader";
import HolesAnalysis from "./analysis/HolesAnalysis";
import styles from "./Repertoire.module.scss";
import YourGames from "./your-games/YourGames";

const RepertoireWithProviders = ({
    repertoireId,
    repertoireData,
    isPublic = false,
    startLine,
    reply,
}: {
    repertoireId: string;
    repertoireData: DbRepertoire;
    isPublic?: boolean;
    /** The position to open, as UCI moves separated by commas */
    startLine?: string;
    /** A move to point out in that position, in UCI notation */
    reply?: string;
}) => {
    return (
        <ConfirmProvider>
            <RepertoireProvider
                repertoireData={repertoireData}
                repertoireId={repertoireId}
            >
                <PositionProvider startLine={startLine}>
                    <StockfishProvider>
                        <MoveHintProvider>
                            <DrawingsProvider>
                                <Repertoire
                                    name={repertoireData.name}
                                    isPublic={isPublic}
                                    reply={reply}
                                />
                            </DrawingsProvider>
                        </MoveHintProvider>
                    </StockfishProvider>
                </PositionProvider>
            </RepertoireProvider>
        </ConfirmProvider>
    );
};

const Repertoire = ({
    name,
    isPublic,
    reply,
}: {
    name?: string;
    isPublic?: boolean;
    reply?: string;
}) => {
    useShowReply(reply);
    const { timeControls, ratings, color } = useRepertoire();

    const [settings, setSettings] = useState<MovePopualritySettings>({
        timeControls,
        ratings,
    });

    return (
        <>
            <AppHeader
                section="repertoires"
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
                    <MoveHistory mode="regular" />
                    <HolesAnalysis settings={settings} />
                </div>
                <div className={styles["research-side"]}>
                    <StockfishAnalysis />
                    <YourGames />
                    <MovePopularity
                        settings={settings}
                        setSettings={setSettings}
                    />
                </div>
            </main>
        </>
    );
};

export default RepertoireWithProviders;
