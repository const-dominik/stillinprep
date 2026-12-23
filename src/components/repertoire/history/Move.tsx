import { isMoveOnPath } from "@/components/utils/chessLogic";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { manageLeaves } from "@/lib/actions/move";
import { useConfirm } from "@/lib/context/confirm/ConfirmContext";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { getTreeLeavesHashes } from "@/lib/utils";
import { MouseEvent, useState } from "react";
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
    const [isHovered, setIsHovered] = useState(false);
    const confirm = useConfirm();

    const isCurrentNode =
        move.moveId === currentNode.moveId &&
        move.player === currentNode.player;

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

    const handleLineCut = async (e: MouseEvent) => {
        e.stopPropagation();

        const isSure = await confirm(
            `Are you sure? This is irreversible and will cut this line up to ${move.parent.getAlgebraicNotation()}.`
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
        <div
            className={classes.join(" ")}
            key={`${move.moveId}${move.player}`}
            onClick={() => setCurrentNode(move)}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            title={isAnalysisNode ? "Analysing path from this move" : ""}
        >
            {move.getAlgebraicNotation()}
            {isHovered && (!mode || mode === "regular") && (
                <div className={styles["cross"]} onClick={handleLineCut}>
                    X
                </div>
            )}
        </div>
    );
};

export default Move;
