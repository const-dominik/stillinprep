import ui from "@/components/ui/ui.module.scss";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useCallback, useEffect } from "react";
import { LuArrowLeft, LuArrowRight } from "react-icons/lu";
import { getNextOnPath } from "./logic";
import styles from "./styles/TreeNavigator.module.scss";

const TreeNavigator = () => {
    const { currentNode, setCurrentNode, lastNode } = usePosition();

    const moveLeft = useCallback(() => {
        if (currentNode !== currentNode.parent) {
            setCurrentNode(currentNode.parent);
        }
    }, [currentNode, setCurrentNode]);

    const moveRight = useCallback(() => {
        const nextMove = getNextOnPath(currentNode, lastNode);
        if (nextMove) setCurrentNode(nextMove);
    }, [currentNode, setCurrentNode, lastNode]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            // arrow keys already mean something in a text field or a select
            if (
                event.target instanceof HTMLElement &&
                event.target.closest("input, select, textarea, dialog")
            )
                return;

            if (event.key === "ArrowLeft") {
                moveLeft();
            } else if (event.key === "ArrowRight") {
                moveRight();
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [moveLeft, moveRight]);

    return (
        <div className={styles["tree-navigator"]}>
            <button
                type="button"
                className={ui["icon-button"]}
                aria-label="Previous move"
                title="Previous move (left arrow key)"
                onClick={moveLeft}
            >
                <LuArrowLeft aria-hidden="true" />
            </button>
            <button
                type="button"
                className={ui["icon-button"]}
                aria-label="Next move"
                title="Next move (right arrow key)"
                onClick={moveRight}
            >
                <LuArrowRight aria-hidden="true" />
            </button>
        </div>
    );
};

export default TreeNavigator;
