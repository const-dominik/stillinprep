import { playUciMove } from "@/components/utils/uci";
import {
    PositionProvider,
    usePosition,
} from "@/lib/context/current-position/PositionContext";
import { RepertoireProvider } from "@/lib/context/repertoire/RepertoireContext";
import { DbRepertoire } from "@/lib/types/backend-types";
import { Line } from "@/lib/types/types";
import { getBaseDbRepertoire } from "@/lib/utils";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";

// the other tests use a mock of it
jest.unmock("@/lib/context/current-position/PositionContext");

const e4e5: Line = [
    { from: [6, 4], to: [4, 4], promotion: "x" },
    { from: [1, 4], to: [3, 4], promotion: "x" },
];

const loadPage = (): DbRepertoire => ({
    ...getBaseDbRepertoire("white"),
    paths: [e4e5],
});

const Position = () => {
    const { currentNode, setCurrentNode } = usePosition();

    return (
        <>
            <output>{currentNode.getLastMoves(10)}</output>
            <button
                onClick={() =>
                    setCurrentNode(playUciMove(currentNode, "g1f3")!.node)
                }
            >
                Play
            </button>
            <button
                onClick={() => {
                    currentNode.remove();
                    setCurrentNode(currentNode.parent);
                }}
            >
                Delete
            </button>
        </>
    );
};

const visit = (page: DbRepertoire, startLine?: string) =>
    render(
        <RepertoireProvider repertoireId="1" repertoireData={page}>
            <PositionProvider startLine={startLine}>
                <Position />
            </PositionProvider>
        </RepertoireProvider>
    );

const getMoveCount = () =>
    screen.getByRole("status").textContent!.trim().split(" ").length;

describe("Coming back to a repertoire", () => {
    it.each([
        ["Play", 3],
        ["Delete", 1],
    ])("remembers changes: %s", (change, moves) => {
        const page = loadPage();
        const { unmount } = visit(page);
        expect(getMoveCount()).toBe(2);
        fireEvent.click(screen.getByText(change));
        unmount();

        visit(page);
        expect(getMoveCount()).toBe(moves);
    });

    it("uses the new data when the page is loaded again", () => {
        const { unmount } = visit(loadPage());
        fireEvent.click(screen.getByText("Play"));
        unmount();

        visit(loadPage());
        expect(getMoveCount()).toBe(2);
    });
});

describe("Opening a repertoire at a position", () => {
    it.each([
        ["e2e4", "1.e4"],
        ["e2e4,c7c5,g1f3", "1.e4"], // only the first move is saved
        ["d2d4", ""],
    ])("follows %s", (line, position) => {
        visit(loadPage(), line);
        expect(screen.getByRole("status").textContent!.trim()).toBe(position);
    });
});
