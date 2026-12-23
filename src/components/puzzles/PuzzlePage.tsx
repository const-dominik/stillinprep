"use client";

import { ConfirmProvider } from "@/lib/context/confirm/ConfirmContext";
import { PositionProvider } from "@/lib/context/current-position/PositionContext";
import { RepertoireProvider } from "@/lib/context/repertoire/RepertoireContext";
import { DbGlobalRepertoire, DbRepertoires } from "@/lib/types/backend-types";
import { SpacedPuzzleData } from "@/lib/types/types";
import Chessboard from "../repertoire/chessboard/Chessboard";
import MoveHistory from "../repertoire/history/MoveHistory";
import AppHeader from "../ui/AppHeader";
import { MovesTreeNode } from "../utils/MovesTree";
import { createRepertoire, usePuzzleManager } from "./logic";
import PuzzleInfo from "./PuzzleInfo";
import PuzzleModeChoice from "./PuzzleModeChoice";
import styles from "./styles/PuzzlePage.module.scss";

const basePuzzle = {
    color: "white" as const,
    root: new MovesTreeNode(),
    startingNode: new MovesTreeNode(),
    targetNode: new MovesTreeNode(),
    solution: [],
    newLeaf: null,
};

const whiteRepertoire = createRepertoire("white");
const blackRepertoire = createRepertoire("black");

const PuzzlePage = ({
    paths,
    repertoires,
    spacedData,
}: {
    paths: DbGlobalRepertoire;
    repertoires: DbRepertoires["owned"];
    spacedData: SpacedPuzzleData;
}) => {
    const {
        mode,
        setMode,
        repertoire,
        setRepertoire,
        currentPuzzle,
        feedback,
        handleFeedback,
        nextPuzzle,
        autoSkip,
        setAutoSkip,
        loading,
        puzzlesNotLoaded,
        retry,
        spacedPuzzlesRemaining,
    } = usePuzzleManager(paths, spacedData);

    const puzzle = currentPuzzle || basePuzzle;

    return (
        <ConfirmProvider>
            <RepertoireProvider
                repertoireId="mock"
                repertoireData={
                    puzzle.color === "white" ? whiteRepertoire : blackRepertoire
                }
            >
                <PositionProvider puzzle={puzzle}>
                    <AppHeader section="puzzles" title="Puzzles" />
                    <main className={styles.container}>
                        <div className={styles.stage}>
                            <Chessboard
                                mode="puzzle"
                                puzzleTree={puzzle}
                                feedbackFunction={handleFeedback}
                                feedback={feedback}
                            />
                        </div>
                        <div className={styles["right-sidebar"]}>
                            <PuzzleInfo
                                puzzle={currentPuzzle}
                                feedback={feedback}
                                autoSkip={autoSkip}
                                setAutoSkip={setAutoSkip}
                                nextPuzzle={nextPuzzle}
                                retry={retry}
                                waiting={loading || puzzlesNotLoaded}
                                needsRepertoire={
                                    mode === "repertoire" && !repertoire
                                }
                                hasLines={
                                    paths.white.length + paths.black.length > 0
                                }
                            />
                            <PuzzleModeChoice
                                mode={mode}
                                setMode={setMode}
                                repertoires={repertoires}
                                repertoire={repertoire}
                                setRepertoire={setRepertoire}
                                spacedPuzzlesAmount={spacedPuzzlesRemaining}
                            />
                        </div>
                        <div className={styles["left-sidebar"]}>
                            <MoveHistory mode="puzzle" />
                        </div>
                    </main>
                </PositionProvider>
            </RepertoireProvider>
        </ConfirmProvider>
    );
};

export default PuzzlePage;
