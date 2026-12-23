import Move from "@/components/repertoire/history/Move";
import "@testing-library/jest-dom";

import { fireEvent, render, screen } from "@testing-library/react";
import { create_e4_e5_Nf3, TestProviders } from "../../../utils";

describe("Move component", () => {
    it("renders the algebraic notation of the move", () => {
        const [e4] = create_e4_e5_Nf3();
        render(
            <TestProviders current={e4}>
                <Move move={e4} isAnalysisNode={false} />
            </TestProviders>
        );

        expect(screen.getByText("e4")).toBeInTheDocument();
    });

    it("highlights current move", () => {
        const [e4] = create_e4_e5_Nf3();
        render(
            <TestProviders current={e4}>
                <Move move={e4} isAnalysisNode={false} />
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
                <Move move={e4} isAnalysisNode={false} />
            </TestProviders>
        );

        const moveElement = screen.getByText(e4.getAlgebraicNotation());
        fireEvent.click(moveElement);

        expect(setCurrentNode).toHaveBeenCalledWith(e4);
    });
});
