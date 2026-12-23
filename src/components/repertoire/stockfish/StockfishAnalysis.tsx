"use client";

import { HintButton } from "@/components/board/MoveHint";
import ui from "@/components/ui/ui.module.scss";
import { updateRepertoireField } from "@/lib/actions/repertoire";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { useStockfishContext } from "@/lib/context/stockfish/StockfishContext";
import useChange from "@/lib/hooks/useChange";
import { isInPrep, PrepMove } from "../InPrep";
import { setLineOnClick } from "../repertoire-utils";
import DepthControl from "./DepthControl";
import { parseStockfishResponse, parseStockfishScore } from "./logic";
import styles from "./styles/StockfishAnalysis.module.scss";

const StockfishAnalysis = () => {
    const { id: repertoireId } = useRepertoire();
    const { multiPV, setDepth, depth } = useStockfishContext();
    const { currentNode, setCurrentNode, setLastNode } = usePosition();

    useChange(() => {
        updateRepertoireField(repertoireId, "depth", String(depth));
    }, [depth, repertoireId]);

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
                                onClick={() =>
                                    setLineOnClick(
                                        setCurrentNode,
                                        setLastNode,
                                        currentNode,
                                        san,
                                        repertoireId
                                    )
                                }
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
