"use client";

import { HintButton } from "@/components/board/MoveHint";
import SaveError from "@/components/ui/SaveError";
import ui from "@/components/ui/ui.module.scss";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useStockfishContext } from "@/lib/context/stockfish/StockfishContext";
import { useSaveSetting } from "@/lib/hooks/useSaveSetting";
import { isInPrep, PrepMove } from "../InPrep";
import { usePlayMove } from "../usePlayMove";
import DepthControl from "./DepthControl";
import { parseStockfishResponse, parseStockfishScore } from "./logic";
import styles from "./styles/StockfishAnalysis.module.scss";

const StockfishAnalysis = () => {
    const { multiPV, setDepth, depth } = useStockfishContext();
    const { currentNode } = usePosition();
    const playMove = usePlayMove();

    const { error, retry } = useSaveSetting("depth", String(depth));

    const currentStockfishLines = multiPV.filter(
        (node) =>
            node.nodeId === currentNode.getMoveHash() &&
            node.line.pv &&
            node.line.pv[0]
    );

    return (
        <section className={`${ui.panel} ${styles["stockfish-lines"]}`}>
            <div className={ui["panel-header"]}>
                <h2 className={ui["panel-title"]}>Best moves</h2>
                <DepthControl setDepth={setDepth} depth={depth} />
            </div>
            <SaveError message={error} onRetry={retry} />

            <ol className={styles["stockfish-lines-list"]}>
                {currentStockfishLines.map((analysisNode, index) => {
                    const san = parseStockfishResponse(
                        analysisNode.line.pv![0],
                        currentNode.board
                    );
                    return (
                        <li key={index}>
                            <HintButton
                                node={currentNode}
                                san={san}
                                className={styles["stockfish-line"]}
                                onClick={() => playMove(currentNode, san)}
                            >
                                <span data-testid="stockfish-move">
                                    <PrepMove
                                        san={san}
                                        inPrep={isInPrep(currentNode, san)}
                                    />
                                </span>
                                <span className={styles["stockfish-score"]}>
                                    {parseStockfishScore(
                                        analysisNode.line.score!
                                    )}
                                </span>
                            </HintButton>
                        </li>
                    );
                })}
                {!currentStockfishLines.length && (
                    <li className={styles.calculating}>Calculating...</li>
                )}
            </ol>
        </section>
    );
};

export default StockfishAnalysis;
