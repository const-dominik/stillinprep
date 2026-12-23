import {
    getShape,
    getSquareAt,
    shapeToArrow,
} from "@/components/board/drawings";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { useDrawings } from "@/lib/context/drawings/DrawingsContext";
import { PiecePosition } from "@/lib/types/types";
import { MouseEvent, PointerEvent, useState } from "react";

type Stroke = {
    node: MovesTreeNode;
    from: PiecePosition;
    /** Null while the pointer is outside the board. */
    to: PiecePosition | null;
};

/**
 * Drawing arrows and circles, with the right button or in draw mode. Listens
 * in the capture phase, so a stroke never reaches the pieces under it.
 */
export const useDrawing = (node: MovesTreeNode, flipped: boolean) => {
    const drawings = useDrawings();
    const [stroke, setStroke] = useState<Stroke | null>(null);

    const isDrawMode = drawings?.isDrawMode ?? false;

    // Holding Control is how a right click is made on a Mac
    const isForDrawing = (e: MouseEvent) =>
        e.button === 2 || (e.button === 0 && (e.ctrlKey || isDrawMode));

    const squareAt = (e: PointerEvent) =>
        getSquareAt(
            e.currentTarget.getBoundingClientRect(),
            e.clientX,
            e.clientY,
            flipped
        );

    const handlers = {
        onPointerDownCapture: (e: PointerEvent) => {
            if (!isForDrawing(e)) return;
            e.stopPropagation();

            const from = squareAt(e);
            if (!drawings || !from || !e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setStroke({ node, from, to: from });
        },
        onMouseDownCapture: (e: MouseEvent) => {
            if (e.button === 0 && !isForDrawing(e)) return;
            e.stopPropagation();
            e.preventDefault();
        },
        onPointerMove: (e: PointerEvent) => {
            if (!stroke) return;
            const to = squareAt(e);
            if (`${to}` !== `${stroke.to}`) setStroke({ ...stroke, to });
        },
        onPointerUp: (e: PointerEvent) => {
            // not stroke.to, which can be a move behind
            const to = squareAt(e);
            if (stroke && to) {
                drawings?.toggle(stroke.node, getShape(stroke.from, to));
            }
            setStroke(null);
        },
        onPointerCancel: () => setStroke(null),
        onContextMenu: (e: MouseEvent) => {
            if (drawings) e.preventDefault();
        },
    };

    const shapes = new Set(drawings?.getShapes(node));
    if (stroke?.to && stroke.node === node) {
        shapes.add(getShape(stroke.from, stroke.to));
    }
    const arrows = [...shapes].map(shapeToArrow);

    return { arrows, handlers, isDrawMode };
};
