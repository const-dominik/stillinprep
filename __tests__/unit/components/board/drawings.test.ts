import {
    getShape,
    getSquareAt,
    shapeToArrow,
    toggleShape,
} from "@/components/board/drawings";

describe("Drawings", () => {
    it("turns squares into shapes and back", () => {
        expect(getShape([7, 6], [5, 5])).toBe("g1f3");
        expect(getShape([4, 4], [4, 4])).toBe("e4");
        expect(shapeToArrow("g1f3")).toEqual({
            from: [7, 6],
            to: [5, 5],
            tone: "drawn",
        });
        expect(shapeToArrow("e4")).toMatchObject({ from: [4, 4], to: [4, 4] });
    });

    it("erases a shape that is drawn again", () => {
        expect(toggleShape(["e4"], "g1f3")).toEqual(["e4", "g1f3"]);
        expect(toggleShape(["e4", "g1f3"], "e4")).toEqual(["g1f3"]);
    });

    it("finds the square under a point from both sides", () => {
        const board = { left: 100, top: 50, width: 800, height: 800 };
        expect(getSquareAt(board, 150, 100, false)).toEqual([0, 0]);
        expect(getSquareAt(board, 150, 100, true)).toEqual([7, 7]);
        expect(getSquareAt(board, 99, 100, false)).toBeNull();
        expect(getSquareAt(board, 150, 850, false)).toBeNull();
    });
});
