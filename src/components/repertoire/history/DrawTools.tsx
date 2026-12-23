import ui from "@/components/ui/ui.module.scss";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useDrawings } from "@/lib/context/drawings/DrawingsContext";
import styles from "./styles/DrawTools.module.scss";

const DrawTools = () => {
    const { currentNode } = usePosition();
    const drawings = useDrawings();
    if (!drawings) return null;

    const { getShapes, clear, isDrawMode, setIsDrawMode } = drawings;

    return (
        <>
            {getShapes(currentNode).length > 0 && (
                <button
                    type="button"
                    className={styles.clear}
                    onClick={() => clear(currentNode)}
                >
                    Clear drawing
                </button>
            )}
            <button
                type="button"
                className={`${ui["icon-button"]} ${styles.draw}`}
                aria-label="Draw on the board"
                aria-pressed={isDrawMode}
                title="Draw arrows and circles (or drag with the right mouse button)"
                onClick={() => setIsDrawMode(!isDrawMode)}
            >
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M2.5 13.5l.7-3L10.7 3a1.2 1.2 0 0 1 1.7 0l.6.6a1.2 1.2 0 0 1 0 1.7l-7.5 7.5-3 .7zM9.3 4.4l2.3 2.3" />
                </svg>
            </button>
        </>
    );
};

export default DrawTools;
