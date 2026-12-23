import { PiecePosition } from "@/lib/types/types";
import styles from "./Arrows.module.scss";

export type Arrow = {
    from: PiecePosition;
    to: PiecePosition;
    /** prep: in the repertoire, gap: no answer to it, hint: a move pointed at */
    tone: "prep" | "gap" | "hint";
};

const SHAFT = 0.085;
const HEAD_WIDTH = 0.23;
const HEAD_LENGTH = 0.36;
const START_GAP = 0.3;

// Drawn along the x axis, then turned towards the target square
const getPoints = (length: number) =>
    [
        [START_GAP, -SHAFT],
        [length - HEAD_LENGTH, -SHAFT],
        [length - HEAD_LENGTH, -HEAD_WIDTH],
        [length, 0],
        [length - HEAD_LENGTH, HEAD_WIDTH],
        [length - HEAD_LENGTH, SHAFT],
        [START_GAP, SHAFT],
    ]
        .map((point) => point.join(","))
        .join(" ");

/** Moves drawn over a board. The board has to be positioned. */
const Arrows = ({
    arrows,
    flipped = false,
}: {
    arrows: Arrow[];
    flipped?: boolean;
}) => {
    if (arrows.length === 0) return null;

    const center = (index: number) => (flipped ? 7 - index : index) + 0.5;

    return (
        <svg className={styles.arrows} viewBox="0 0 8 8" aria-hidden="true">
            {arrows.map(({ from, to, tone }) => {
                const [x, y] = [center(from[1]), center(from[0])];
                const [dx, dy] = [center(to[1]) - x, center(to[0]) - y];
                const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

                return (
                    <polygon
                        key={`${from}${to}${tone}`}
                        className={`${styles.arrow} ${styles[tone]}`}
                        points={getPoints(Math.hypot(dx, dy))}
                        transform={`translate(${x} ${y}) rotate(${angle})`}
                    />
                );
            })}
        </svg>
    );
};

export default Arrows;
