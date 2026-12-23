"use client";

import slideStyles from "@/components/board/slide.module.scss";
import { getSlideStyle, Slide } from "@/components/board/slides";
import { Pieces, Player } from "@/lib/types/types";
import {
    getCurrentPlayerPieces,
    pieceAssets,
    positionToAlgebraicNotation,
    xToFile,
    yToRank,
} from "@/lib/utils";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import Image from "next/image";
import { KeyboardEvent } from "react";
import { getSquareClasses } from "./logic";
import styles from "./styles/Square.module.scss";

const pieceNames: Record<Exclude<Pieces, Pieces.EMPTY>, string> = {
    [Pieces.WHITE_PAWN]: "white pawn",
    [Pieces.WHITE_BISHOP]: "white bishop",
    [Pieces.WHITE_KNIGHT]: "white knight",
    [Pieces.WHITE_ROOK]: "white rook",
    [Pieces.WHITE_QUEEN]: "white queen",
    [Pieces.WHITE_KING]: "white king",
    [Pieces.BLACK_PAWN]: "black pawn",
    [Pieces.BLACK_BISHOP]: "black bishop",
    [Pieces.BLACK_KNIGHT]: "black knight",
    [Pieces.BLACK_ROOK]: "black rook",
    [Pieces.BLACK_QUEEN]: "black queen",
    [Pieces.BLACK_KING]: "black king",
};

type SquareProps = {
    x: number;
    y: number;
    piece: Pieces;
    isSelected: boolean;
    isMoveLegal: boolean;
    isPieceOnSquare: boolean;
    isChecked: boolean;
    promotionData: [boolean, boolean];
    currentPlayer: Player;
    flipped?: boolean;
    isLastMove?: boolean;
    slide?: Slide;
    onMouseDown: (x: number, y: number) => void;
};

const Square = ({
    x,
    y,
    piece,
    isSelected,
    isMoveLegal,
    isPieceOnSquare,
    isChecked,
    promotionData: [promoting, isChoosable],
    currentPlayer,
    flipped = false,
    isLastMove = false,
    slide,
    onMouseDown,
}: SquareProps) => {
    const isDark = (x + y) % 2 === 1;
    const currentPlayerPieces = getCurrentPlayerPieces(currentPlayer);
    const isCurrentPlayerPiece = currentPlayerPieces.includes(piece);

    const { listeners, setNodeRef, isDragging } = useDraggable({
        id: `${x}-${y}`,
        data: { fromX: x, fromY: y },
        disabled: !isCurrentPlayerPiece,
    });

    const { setNodeRef: setNodeRefDrop, isOver } = useDroppable({
        id: `${x}-${y}`,
        data: { toX: x, toY: y },
    });

    const classes = getSquareClasses(
        isDark,
        promoting,
        isChoosable,
        isMoveLegal,
        isPieceOnSquare,
        isChecked,
        isOver,
        isSelected
    );

    if (isLastMove && !isSelected) classes.push(styles["last-move"]);

    if (slide) classes.push(styles.sliding);

    const isActionable = promoting
        ? isChoosable
        : isCurrentPlayerPiece || isMoveLegal;
    const squareName = positionToAlgebraicNotation([y, x]);
    const pieceName = piece === Pieces.EMPTY ? "" : pieceNames[piece];

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        onMouseDown(x, y);
    };

    // Only squares that do something are tab stops: your pieces, and the legal
    // targets once a piece is selected. The others stay focusable from code, so
    // focus isn't lost on the square you just moved to.
    const controlProps = isActionable
        ? {
              role: "button",
              tabIndex: 0,
              "aria-pressed": isSelected,
              "aria-label": promoting
                  ? `Promote to ${pieceName}`
                  : [isMoveLegal && "Move to", squareName, pieceName]
                        .filter(Boolean)
                        .join(" "),
              onKeyDown: handleKeyDown,
          }
        : { tabIndex: -1 };

    return (
        <div
            className={classes.join(" ")}
            onMouseDown={() => onMouseDown(x, y)}
            ref={setNodeRefDrop}
            {...controlProps}
        >
            {promoting && !isChoosable && <div className={styles.overlay} />}
            {piece !== Pieces.EMPTY && (
                <div
                    ref={setNodeRef}
                    className={
                        isCurrentPlayerPiece ? styles.draggable : undefined
                    }
                    style={{ opacity: isDragging ? 0.5 : 1 }}
                    {...listeners}
                >
                    <div
                        // a new key, so the same square can slide again
                        key={slide ? `${slide.from}` : "still"}
                        className={
                            slide
                                ? `${styles["piece-wrapper"]} ${slideStyles.slide}`
                                : styles["piece-wrapper"]
                        }
                        style={slide && getSlideStyle(slide, flipped)}
                    >
                        <Image
                            src={pieceAssets[piece]}
                            alt={`${pieceName} on ${squareName}`}
                            width={0}
                            height={0}
                            sizes="5vw"
                            style={{ width: "80%", height: "auto" }}
                            draggable={false}
                        />
                    </div>
                </div>
            )}
            {x === (flipped ? 7 : 0) && (
                <span className={styles.rank} aria-hidden="true">
                    {yToRank(y)}
                </span>
            )}
            {y === (flipped ? 0 : 7) && (
                <span className={styles.file} aria-hidden="true">
                    {xToFile(x)}
                </span>
            )}
        </div>
    );
};

export default Square;
