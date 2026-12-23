import { isMoveOnPath } from "@/components/utils/chessLogic";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { manageLeaves } from "@/lib/actions/move";
import { useConfirm } from "@/lib/context/confirm/ConfirmContext";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { getTreeLeavesHashes } from "@/lib/utils";
import { useEffect, useRef } from "react";
import { LuTrash2 } from "react-icons/lu";
import styles from "./styles/Move.module.scss";

const Move = ({
    move,
    setLine,
    mode,
    isAnalysisNode,
}: {
    move: MovesTreeNode;
    setLine: (node: MovesTreeNode) => void;
    isAnalysisNode: boolean;
    mode?: "regular" | "puzzle";
}) => {
    const { currentNode, setLastNode, setCurrentNode } = usePosition();
    const { id: repertoireId } = useRepertoire();
    const buttonRef = useRef<HTMLButtonElement>(null);
    const confirm = useConfirm();

    const notation = move.getAlgebraicNotation();
    const canDelete = !mode || mode === "regular";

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

    const saveLineCut = (node: MovesTreeNode) =>
        manageLeaves(
            repertoireId,
            getTreeLeavesHashes(node),
            node.parent.children.length > 1
                ? undefined
                : node.parent.getMoveHash()
        );

    const handleLineCut = async () => {
        const isSure = await confirm(
            `Delete ${notation} and every move after it? You can't undo this.`,
            "Delete moves"
        );

        if (isSure) {
            saveLineCut(move);
            move.remove();
            if (isMoveOnPath(currentNode, move)) {
                setLine(move.parent);
            } else {
                setLastNode(move.parent);
            }
        }
    };

    return (
        <div className={styles.cell}>
            <button
                type="button"
                ref={buttonRef}
                className={classes.join(" ")}
                aria-current={isCurrentNode ? "step" : undefined}
                onClick={() => setCurrentNode(move)}
                title={
                    isAnalysisNode
                        ? "Gaps are checked from this move"
                        : undefined
                }
            >
                {notation}
            </button>
            {canDelete && (
                <button
                    type="button"
                    className={styles["delete-move"]}
                    aria-label={`Delete ${notation} and the moves after it`}
                    title={`Delete ${notation} and the moves after it`}
                    onClick={handleLineCut}
                >
                    <LuTrash2 aria-hidden="true" />
                </button>
            )}
        </div>
    );
};

export default Move;
