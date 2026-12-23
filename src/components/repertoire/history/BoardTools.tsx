import ui from "@/components/ui/ui.module.scss";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useDrawings } from "@/lib/context/drawings/DrawingsContext";
import { useMoveArrowsSetting } from "@/lib/hooks/useMoveArrowsSetting";
import { LuEye, LuEyeOff, LuPencil } from "react-icons/lu";
import styles from "./styles/BoardTools.module.scss";

const BoardTools = () => {
    const { currentNode } = usePosition();
    const drawings = useDrawings();
    const { isShown, toggle } = useMoveArrowsSetting();
    if (!drawings) return null;

    const { getShapes, clear, isDrawMode, setIsDrawMode } = drawings;
    const areArrowsShown = isShown !== false;
    const ArrowsIcon = areArrowsShown ? LuEye : LuEyeOff;

    return (
        <>
            {getShapes(currentNode).length > 0 && (
                <button
                    type="button"
                    className={styles.clear}
                    data-label
                    aria-label="Clear drawing"
                    onClick={() => clear(currentNode)}
                >
                    Clear
                </button>
            )}
            <button
                type="button"
                className={ui["icon-button"]}
                aria-label="Arrows for saved moves and gaps"
                aria-pressed={areArrowsShown}
                title={`${areArrowsShown ? "Hide" : "Show"} the arrows for saved moves and gaps`}
                onClick={toggle}
            >
                <ArrowsIcon aria-hidden="true" />
            </button>
            <button
                type="button"
                className={`${ui["icon-button"]} ${styles.draw}`}
                aria-label="Draw on the board"
                aria-pressed={isDrawMode}
                title="Draw arrows and circles (or drag with the right mouse button)"
                onClick={() => setIsDrawMode(!isDrawMode)}
            >
                <LuPencil aria-hidden="true" />
            </button>
        </>
    );
};

export default BoardTools;
