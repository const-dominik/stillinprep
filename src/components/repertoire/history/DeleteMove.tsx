import ui from "@/components/ui/ui.module.scss";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { useConfirm } from "@/lib/context/confirm/ConfirmContext";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useSavedMoves } from "@/lib/context/saved-moves/SavedMovesContext";
import { LuTrash2 } from "react-icons/lu";

/** Deletes the current move, with everything that follows it. */
const DeleteMove = ({
    setLine,
}: {
    setLine: (node: MovesTreeNode) => void;
}) => {
    const { currentNode: move } = usePosition();
    const savedMoves = useSavedMoves();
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

        const deletion = savedMoves?.remove(move);
        setLine(move.parent);
        if ((await deletion) === false) setLine(move);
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
