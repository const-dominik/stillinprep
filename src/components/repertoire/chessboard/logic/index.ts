import { blackPromotionPieces, whitePromotionPieces } from "@/lib/chess";
import {
    PendingPromotion,
    PiecePosition,
    Pieces,
    Player,
} from "@/lib/types/types";
import styles from "../styles/Square.module.scss";

export const getSquareClasses = (
    isDark: boolean,
    promoting: boolean,
    isChoosable: boolean,
    isMoveLegal: boolean,
    isPieceOnSquare: boolean,
    isChecked: boolean,
    isOver: boolean,
    isSelected: boolean
) => {
    const classes: string[] = [];

    classes.push(isDark ? styles.dark : styles.light);

    if (!promoting || isChoosable) {
        classes.push(styles.pointer);
    }

    if (isMoveLegal) {
        classes.push(
            isPieceOnSquare ? styles["under-attack"] : styles["legal-move"]
        );
    }

    if (isChecked) {
        classes.push(styles.checked);
    }

    if (isOver && isMoveLegal) {
        classes.push(styles.hovered);
    }

    if (isSelected) {
        classes.push(styles.selected);
    }

    return classes;
};

export const getPromotionSquares = (
    pendingPromotion: PendingPromotion,
    currentPlayer: Player
): [PiecePosition, Pieces][] => {
    if (!pendingPromotion) return [];
    const [y, x] = pendingPromotion.to;
    const pieces =
        currentPlayer === "white" ? whitePromotionPieces : blackPromotionPieces;
    const dir = currentPlayer === "white" ? 1 : -1;
    return pieces.toReversed().map((piece, i) => [[y + i * dir, x], piece]);
};
