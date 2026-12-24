import { useArrows } from "@/components/board/MoveHint";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useDrawings } from "@/lib/context/drawings/DrawingsContext";
import { useMoveArrowsSetting } from "@/lib/hooks/useMoveArrowsSetting";
import { LuPencil } from "react-icons/lu";
import styles from "./styles/BoardTools.module.scss";

const BoardTools = () => {
    const { currentNode } = usePosition();
    const drawings = useDrawings();
    const { isShown, toggle } = useMoveArrowsSetting();
    const hasMoveArrows = useArrows(currentNode).some(
        ({ tone }) => tone !== "hint"
    );
    if (!drawings) return null;

    const { getShapes, clear, isDrawMode, setIsDrawMode } = drawings;
    const hasShapes = getShapes(currentNode).length > 0;

    return (
        <div
            className={
                hasMoveArrows || hasShapes
                    ? styles.tools
                    : `${styles.tools} ${styles["only-draw"]}`
            }
        >
            {hasMoveArrows && (
                <label
                    className={styles.toggle}
                    title="Blue arrows are your saved moves, red ones are gaps"
                >
                    <input
                        type="checkbox"
                        checked={isShown !== false}
                        onChange={toggle}
                    />
                    Show saved moves and gaps
                </label>
            )}
            <button
                type="button"
                className={`${styles.tool} ${styles.draw}`}
                aria-pressed={isDrawMode}
                onClick={() => setIsDrawMode(!isDrawMode)}
            >
                <LuPencil aria-hidden="true" />
                Draw
            </button>
            {hasShapes && (
                <button
                    type="button"
                    className={styles.tool}
                    aria-label="Clear drawing"
                    onClick={() => clear(currentNode)}
                >
                    Clear
                </button>
            )}
            {isDrawMode && (
                <p className={styles.hint} role="status">
                    Drag across the board for an arrow, or press a square for a
                    circle.
                </p>
            )}
        </div>
    );
};

export default BoardTools;
