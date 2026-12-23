import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useCallback, useEffect } from "react";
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
            <div className={styles["arrow"]} onClick={() => moveLeft()}>
                ←
            </div>
            <div className={styles["arrow"]} onClick={() => moveRight()}>
                →
            </div>
        </div>
    );
};

export default TreeNavigator;
