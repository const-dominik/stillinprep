import { MovesTreeNode } from "@/components/utils/MovesTree";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useEffect, useRef } from "react";
import styles from "./styles/Move.module.scss";

const Move = ({
    move,
    isAnalysisNode,
}: {
    move: MovesTreeNode;
    isAnalysisNode: boolean;
}) => {
    const { currentNode, setCurrentNode } = usePosition();
    const buttonRef = useRef<HTMLButtonElement>(null);

    const notation = move.getAlgebraicNotation();

    const isCurrentNode =
        move.moveId === currentNode.moveId &&
        move.player === currentNode.player;

    // keep the current move visible in a long line, without moving the page
    useEffect(() => {
        const button = buttonRef.current;
        const list = button?.closest("[data-move-list]");
        if (!isCurrentNode || !button || !list) return;

        const { top, bottom } = button.getBoundingClientRect();
        const box = list.getBoundingClientRect();
        if (top < box.top) list.scrollTop -= box.top - top;
        if (bottom > box.bottom) list.scrollTop += bottom - box.bottom;
    }, [isCurrentNode]);

    const classes = [styles["move"]];

    if (isCurrentNode) {
        if (isAnalysisNode) {
            classes.push(styles["current-analysis"]);
        } else {
            classes.push(styles["current-move"]);
        }
    }

    if (isAnalysisNode && !isCurrentNode) {
        classes.push(styles["analysis-node"]);
    }

    return (
        <button
            type="button"
            ref={buttonRef}
            className={classes.join(" ")}
            aria-current={isCurrentNode ? "step" : undefined}
            onClick={() => setCurrentNode(move)}
            title={
                isAnalysisNode ? "Gaps are checked from this move" : undefined
            }
        >
            {notation}
        </button>
    );
};

export default Move;
