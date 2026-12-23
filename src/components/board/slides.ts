import { MovesTreeNode } from "@/components/utils/MovesTree";
import { PiecePosition } from "@/lib/types/types";

/** A piece that just arrived on a square, and the square it came from. */
export type Slide = { from: PiecePosition; to: PiecePosition };

const getMoveSlides = (node: MovesTreeNode): Slide[] => {
    const slides = [{ from: node.from, to: node.to }];
    const castled = node.castled();

    if (castled) {
        const y = node.from[0];
        slides.push(
            castled === "short"
                ? { from: [y, 7], to: [y, 5] }
                : { from: [y, 0], to: [y, 3] }
        );
    }

    return slides;
};

/** Pieces to slide after a step forward or back. A longer jump has none. */
export const getSlides = (
    previous: MovesTreeNode,
    current: MovesTreeNode
): Slide[] => {
    if (previous === current) return [];
    if (current.parent === previous) return getMoveSlides(current);
    if (previous.parent === current) {
        return getMoveSlides(previous).map(({ from, to }) => ({
            from: to,
            to: from,
        }));
    }
    return [];
};

export const findSlide = (slides: Slide[], y: number, x: number) =>
    slides.find(({ to }) => to[0] === y && to[1] === x);

/** Where the slide starts, in squares, for the board as it's drawn. */
export const getSlideStyle = ({ from, to }: Slide, flipped: boolean) => {
    const direction = flipped ? -1 : 1;
    return {
        "--slide-x": (from[1] - to[1]) * direction,
        "--slide-y": (from[0] - to[0]) * direction,
    } as React.CSSProperties;
};
