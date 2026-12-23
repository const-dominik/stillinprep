import ui from "@/components/ui/ui.module.scss";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { manageLeaves } from "@/lib/actions/move";
import { useConfirm } from "@/lib/context/confirm/ConfirmContext";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { getTreeLeavesHashes } from "@/lib/utils";
import { LuTrash2 } from "react-icons/lu";

/** Deletes the current move, with everything that follows it. */
const DeleteMove = ({
    setLine,
}: {
    setLine: (node: MovesTreeNode) => void;
}) => {
    const { currentNode: move } = usePosition();
    const { id: repertoireId } = useRepertoire();
    const confirm = useConfirm();

    const isStart = move.parent === move;
    const notation = move.getAlgebraicNotation();
    const label = isStart
        ? "Delete a move"
        : `Delete ${notation} and the moves after it`;

    const handleDelete = async () => {
        const isSure = await confirm(
            `Delete ${notation} and every move after it? You can't undo this.`,
            "Delete moves"
        );
        if (!isSure) return;

        manageLeaves(
            repertoireId,
            getTreeLeavesHashes(move),
            move.parent.children.length > 1
                ? undefined
                : move.parent.getMoveHash()
        );
        move.remove();
        setLine(move.parent);
    };

    return (
        <button
            type="button"
            className={ui["icon-button"]}
            aria-label={label}
            title={label}
            disabled={isStart}
            onClick={handleDelete}
        >
            <LuTrash2 aria-hidden="true" />
        </button>
    );
};

export default DeleteMove;
