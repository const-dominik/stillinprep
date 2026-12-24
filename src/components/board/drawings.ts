import { Arrow } from "@/components/board/Arrows";
import {
    fileAndRankToPosition,
    positionToAlgebraicNotation,
} from "@/lib/chess";
import { PiecePosition } from "@/lib/types/types";

/**
 * Something the user drew on the board, the way it's saved: an arrow is the
 * squares it connects ("g1f3"), and a circle is its square ("e4").
 */
export type Shape = string;

export const getShape = (from: PiecePosition, to: PiecePosition): Shape => {
    const [start, end] = [from, to].map(positionToAlgebraicNotation);
    return start === end ? start : `${start}${end}`;
};

/** Drawing the same thing again erases it. */
export const toggleShape = (shapes: Shape[], shape: Shape): Shape[] =>
    shapes.includes(shape)
        ? shapes.filter((other) => other !== shape)
        : [...shapes, shape];

export const shapeToArrow = (shape: Shape): Arrow => {
    const from = fileAndRankToPosition(shape.slice(0, 2));
    return {
        from,
        to: shape.length > 2 ? fileAndRankToPosition(shape.slice(2)) : from,
        tone: "drawn",
    };
};

/** The square under a point, or null outside the board. */
export const getSquareAt = (
    board: Pick<DOMRect, "left" | "top" | "width" | "height">,
    x: number,
    y: number,
    flipped: boolean
): PiecePosition | null => {
    const column = Math.floor(((x - board.left) / board.width) * 8);
    const row = Math.floor(((y - board.top) / board.height) * 8);
    // written this way round, so NaN from a board without a size is outside
    if (!(column >= 0 && column < 8 && row >= 0 && row < 8)) return null;

    return flipped ? [7 - row, 7 - column] : [row, column];
};
