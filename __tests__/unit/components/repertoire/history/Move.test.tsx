import Move from "@/components/repertoire/history/Move";
import "@testing-library/jest-dom";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { create_e4_e5_Nf3, TestProviders } from "../../../utils";

jest.mock("@/lib/actions/move", () => ({
    manageLeaves: jest.fn(),
}));

describe("Move component", () => {
    it("renders the algebraic notation of the move", () => {
        const [e4] = create_e4_e5_Nf3();
        render(
            <TestProviders current={e4}>
                <Move move={e4} setLine={jest.fn} isAnalysisNode={false} />,
            </TestProviders>
        );

        expect(screen.getByText("e4")).toBeInTheDocument();
    });

    it("highlights current move", () => {
        const [e4] = create_e4_e5_Nf3();
        render(
            <TestProviders current={e4}>
                <Move move={e4} setLine={jest.fn} isAnalysisNode={false} />,
            </TestProviders>
        );
        const moveElement = screen.getByText(e4.getAlgebraicNotation());

        expect(moveElement.className).toContain("current-move");
    });

    it("calls setCurrentNode on click", () => {
        const setCurrentNode = jest.fn();
        const [e4] = create_e4_e5_Nf3();
        render(
            <TestProviders current={e4} mockSetRoot={setCurrentNode}>
                <Move move={e4} setLine={jest.fn} isAnalysisNode={false} />,
            </TestProviders>
        );

        const moveElement = screen.getByText(e4.getAlgebraicNotation());
        fireEvent.click(moveElement);

        expect(setCurrentNode).toHaveBeenCalledWith(e4);
    });

    it("offers to delete moves in the editor but not in puzzles", () => {
        const [e4] = create_e4_e5_Nf3();
        const name = "Delete e4 and the moves after it";

        const { rerender } = render(
            <TestProviders current={e4}>
                <Move move={e4} setLine={jest.fn} isAnalysisNode={false} />
            </TestProviders>
        );
        expect(screen.getByRole("button", { name })).toBeInTheDocument();

        rerender(
            <TestProviders current={e4}>
                <Move
                    move={e4}
                    setLine={jest.fn}
                    isAnalysisNode={false}
                    mode="puzzle"
                />
            </TestProviders>
        );
        expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    });

    it("displays modal and tries to remove line when delete is clicked", async () => {
        const [e4, e5] = create_e4_e5_Nf3();
        const setLastNode = jest.fn();
        const setLine = jest.fn();
        const setCurrentNode = jest.fn();
        render(
            <TestProviders
                current={e5}
                mockSetLast={setLastNode}
                mockSetRoot={setCurrentNode}
            >
                <Move move={e5} setLine={setLine} isAnalysisNode={false} />,
            </TestProviders>
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Delete e5 and the moves after it",
            })
        );
        expect(
            await screen.findByText(
                "Delete e5 and every move after it? You can't undo this."
            )
        ).toBeInTheDocument();

        const yes = await screen.findByText("Delete moves");
        fireEvent.click(yes);

        await waitFor(() => {
            expect(setLine).toHaveBeenCalledWith(e4);
            expect(setLastNode).not.toHaveBeenCalled();
        });
    });
});
