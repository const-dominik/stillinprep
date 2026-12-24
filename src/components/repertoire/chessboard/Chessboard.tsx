"use client";

import Arrows, { Arrow } from "@/components/board/Arrows";
import { getSquareAt } from "@/components/board/drawings";
import { isSameMove, useArrows } from "@/components/board/MoveHint";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import {
    closestCenter,
    DndContext,
    DragOverlay,
    PointerSensor,
    useSensor,
} from "@dnd-kit/core";
import { snapCenterToCursor } from "@dnd-kit/modifiers";
import Image from "next/image";
import styles from "./styles/Chessboard.module.scss";

import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useMoveArrowsSetting } from "@/lib/hooks/useMoveArrowsSetting";
import { Pieces, Puzzle, PuzzleFeedback } from "@/lib/types/types";
import { pieceAssets } from "@/lib/utils";
import { useId, useRef, useState } from "react";
import { useChessboard } from "./logic/useChessboard";
import { useDrawing } from "./logic/useDrawing";

/** Says no, every time: the message alone looks the same twice in a row. */
const shake = (element: HTMLElement | null) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    element?.animate(
        [0, -6, 5, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 260, easing: "ease-out" }
    );
};

const Chessboard = ({
    mode,
    feedbackFunction,
    puzzleTree,
    feedback,
    shownMove,
}: {
    mode?: "puzzle" | "regular";
    feedbackFunction?: (feedback: PuzzleFeedback, nodeId?: string) => void;
    puzzleTree?: Puzzle;
    feedback?: PuzzleFeedback;
    /** the answer to a puzzle, for someone who is stuck */
    shownMove?: MovesTreeNode | null;
}) => {
    const boardRef = useRef<HTMLDivElement>(null);

    const handleFeedback = (status: PuzzleFeedback, nodeId?: string) => {
        if (status === "wrong") shake(boardRef.current);
        feedbackFunction?.(status, nodeId);
    };

    const { board, color, renderSquare, changeSelectedPiece, handleDrop } =
        useChessboard(mode, handleFeedback, puzzleTree, feedback);

    const [draggedPiece, setDraggedPiece] = useState<Pieces | null>(null);
    const releaseRef = useRef<PointerEvent | null>(null);
    const { currentNode, lastNode } = usePosition();
    const { isShown } = useMoveArrowsSetting();
    const moveArrows = useArrows(currentNode, isShown === true);
    const drawing = useDrawing(currentNode, color === "black");
    const answer: Arrow[] =
        shownMove && shownMove.parent === currentNode
            ? [{ from: shownMove.from, to: shownMove.to, tone: "prep" }]
            : [];
    // the other arrows would give the puzzle away
    const arrows = mode === "puzzle" ? answer : moveArrows;
    // what you drew covers the arrow of the same move
    const visibleArrows = [
        ...arrows.filter(
            (arrow) => !drawing.arrows.some((drawn) => isSameMove(drawn, arrow))
        ),
        ...drawing.arrows,
    ];

    const handleDragStart = (e: DragStartEvent) => {
        if (
            feedback &&
            (feedback === "done" ||
                feedback === "correct" ||
                currentNode !== lastNode)
        )
            return;
        const data = e.active.data.current;
        if (!data) return;

        releaseRef.current = null;
        window.addEventListener(
            "pointerup",
            (release) => {
                releaseRef.current = release;
            },
            { capture: true, once: true }
        );

        const piece = board[data.fromY][data.fromX];
        setDraggedPiece(piece);
        changeSelectedPiece([data.fromY, data.fromX]);
    };

    /** The square under the pointer when it let go of the piece. */
    const getReleaseSquare = () => {
        const release = releaseRef.current;
        if (!release || !boardRef.current) return null;
        return getSquareAt(
            boardRef.current.getBoundingClientRect(),
            release.clientX,
            release.clientY,
            color === "black"
        );
    };

    const handleDragEnd = (e: DragEndEvent) => {
        setDraggedPiece(null);

        // e.over can be a few moves behind the pointer after a quick drag. It's
        // still the closest square when the piece is dropped outside the board.
        const over = e.over?.data.current;
        const square = getReleaseSquare() ?? (over && [over.toY, over.toX]);
        if (!square) return;

        const [y, x] = square;
        handleDrop(x, y);
        changeSelectedPiece(null);
    };

    const sensors = useSensor(PointerSensor, {
        activationConstraint: { distance: 0 },
    });

    return (
        <DndContext
            id={useId()}
            sensors={[sensors]}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setDraggedPiece(null)}
            collisionDetection={closestCenter}
        >
            <div
                ref={boardRef}
                className={[
                    styles.board,
                    feedback === "correct" && styles.solved,
                    drawing.isDrawMode && styles.drawing,
                ]
                    .filter(Boolean)
                    .join(" ")}
                {...drawing.handlers}
            >
                {board.map((row, rowIndex) => {
                    const y = color === "black" ? 7 - rowIndex : rowIndex;
                    return (
                        <div className={styles.row} key={rowIndex}>
                            {row.map((_, colIndex) => {
                                const x =
                                    color === "black" ? 7 - colIndex : colIndex;
                                return renderSquare(x, y);
                            })}
                        </div>
                    );
                })}
                <Arrows arrows={visibleArrows} flipped={color === "black"} />
            </div>
            <DragOverlay
                adjustScale={false}
                modifiers={[snapCenterToCursor]}
                dropAnimation={null}
            >
                {draggedPiece && (
                    <Image
                        src={pieceAssets[draggedPiece]}
                        alt=""
                        width={0}
                        height={0}
                        sizes="5vw"
                        style={{
                            width: "80%",
                            height: "auto",
                            cursor: "grabbing",
                        }}
                        draggable={false}
                    />
                )}
            </DragOverlay>
        </DndContext>
    );
};

export default Chessboard;
