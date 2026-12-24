import { pieceAssets } from "@/lib/chess";
import { Chessboard, PiecePosition, Pieces } from "@/lib/types/types";
import Arrows, { Arrow } from "./Arrows";
import slideStyles from "./slide.module.scss";
import { findSlide, getSlideStyle, Slide } from "./slides";
import styles from "./StaticBoard.module.scss";

/** A picture of a position, as wide as its container. */
const StaticBoard = ({
    board,
    flipped = false,
    label,
    lastMove,
    arrows = [],
    slides = [],
}: {
    board: Chessboard;
    flipped?: boolean;
    /** Leave out when the text next to the board already says what it shows */
    label?: string;
    lastMove?: Slide;
    arrows?: Arrow[];
    slides?: Slide[];
}) => {
    const place = ([y, x]: PiecePosition) => ({
        left: `${(flipped ? 7 - x : x) * 12.5}%`,
        top: `${(flipped ? 7 - y : y) * 12.5}%`,
    });

    return (
        <div
            className={styles.board}
            {...(label
                ? { role: "img", "aria-label": label }
                : { "aria-hidden": true })}
        >
            {lastMove &&
                [lastMove.from, lastMove.to].map((square) => (
                    <div
                        key={square.join()}
                        className={styles.last}
                        style={place(square)}
                    />
                ))}
            {board.flatMap((row, y) =>
                row.map((piece, x) => {
                    if (piece === Pieces.EMPTY) return null;
                    const slide = findSlide(slides, y, x);

                    return (
                        <div
                            // a new key, so the same square can slide again
                            key={`${y}${x}${piece}${slide?.from ?? ""}`}
                            className={
                                slide
                                    ? `${styles.piece} ${styles.sliding} ${slideStyles.slide}`
                                    : styles.piece
                            }
                            style={{
                                ...place([y, x]),
                                ...(slide && getSlideStyle(slide, flipped)),
                            }}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element -- small SVGs, nothing to optimize */}
                            <img
                                src={pieceAssets[piece]}
                                alt=""
                                draggable={false}
                            />
                        </div>
                    );
                })
            )}
            <Arrows arrows={arrows} flipped={flipped} />
        </div>
    );
};

export default StaticBoard;
