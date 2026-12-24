"use client";

import SaveError from "@/components/ui/SaveError";
import ui from "@/components/ui/ui.module.scss";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useDrawings } from "@/lib/context/drawings/DrawingsContext";
import { useSavedMoves } from "@/lib/context/saved-moves/SavedMovesContext";
import BoardTools from "./BoardTools";
import DeleteMove from "./DeleteMove";
import { getGroupedMoves } from "./logic";
import Move from "./Move";
import SavedLines from "./SavedLines";
import styles from "./styles/MoveHistory.module.scss";
import TreeNavigator from "./TreeNavigator";

const MoveHistory = (
    { mode }: { mode?: "regular" | "puzzle" } = { mode: "regular" }
) => {
    const { lastNode, setLastNode, setCurrentNode, analysisNode } =
        usePosition();

    const drawingError = useDrawings()?.error;
    const savedMoves = useSavedMoves();

    const groupedMoves = getGroupedMoves(lastNode);

    const setLine = (node: MovesTreeNode) => {
        let lastNode = node;
        while (lastNode.children.length === 1) {
            lastNode = lastNode.children[0];
        }
        setLastNode(lastNode);
        setCurrentNode(node);
    };

    return (
        <section className={`${ui.panel} ${styles["history-container"]}`}>
            <div className={ui["panel-header"]}>
                <h2 className={ui["panel-title"]}>Moves</h2>
                <div className={styles.tools}>
                    {mode !== "puzzle" && <DeleteMove setLine={setLine} />}
                    <TreeNavigator />
                </div>
            </div>
            {mode !== "puzzle" && <BoardTools />}
            <div className={styles["move-history"]} data-move-list>
                {groupedMoves.length === 0 && (
                    <p className={ui.note}>
                        {mode === "puzzle"
                            ? "The moves of the puzzle show up here."
                            : "Play a move on the board to start this line."}
                    </p>
                )}
                {groupedMoves.map(({ moveNumber, whiteMove, blackMove }) => (
                    <div key={moveNumber} className={styles["move-pair"]}>
                        <span className={styles["move-number"]}>
                            {moveNumber}
                        </span>
                        <Move
                            move={whiteMove}
                            isAnalysisNode={whiteMove === analysisNode}
                        />
                        {!blackMove && <span />}
                        {blackMove && (
                            <Move
                                move={blackMove}
                                isAnalysisNode={blackMove === analysisNode}
                            />
                        )}
                    </div>
                ))}
            </div>
            <SaveError
                message={savedMoves?.error ?? null}
                onRetry={savedMoves?.retry}
            />
            {drawingError && (
                <p className={ui.note} role="alert">
                    {drawingError}
                </p>
            )}
            {mode !== "puzzle" && <SavedLines setLine={setLine} />}
        </section>
    );
};

export default MoveHistory;
