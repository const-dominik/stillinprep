import { getSlides, getSlideStyle } from "@/components/board/slides";
import { playUciLine } from "@/components/utils/uci";

const castled = playUciLine([
    "e2e4",
    "e7e5",
    "g1f3",
    "b8c6",
    "f1c4",
    "f8c5",
    "e1g1",
])!;

describe("getSlides", () => {
    it("slides the king and the rook when castling", () => {
        expect(getSlides(castled.parent, castled)).toEqual([
            { from: [7, 4], to: [7, 6] },
            { from: [7, 7], to: [7, 5] },
        ]);
    });

    it("slides a move back when it's undone", () => {
        const bishop = castled.parent;
        expect(getSlides(bishop, bishop.parent)).toEqual([
            { from: [3, 2], to: [0, 5] },
        ]);
    });

    it("has no slides for a jump to another position", () => {
        expect(getSlides(castled.parent.parent, castled)).toEqual([]);
        expect(getSlides(castled, castled)).toEqual([]);
    });

    it("turns the slide around on a flipped board", () => {
        const slide = { from: [6, 4], to: [4, 3] } as const;
        const move = { from: [...slide.from], to: [...slide.to] } as {
            from: [number, number];
            to: [number, number];
        };
        expect(getSlideStyle(move, false)).toEqual({
            "--slide-x": 1,
            "--slide-y": 2,
        });
        expect(getSlideStyle(move, true)).toEqual({
            "--slide-x": -1,
            "--slide-y": -2,
        });
    });
});
