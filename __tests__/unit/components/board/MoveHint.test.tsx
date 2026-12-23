import {
    Gap,
    HintButton,
    MoveHintProvider,
    useArrows,
    useShowGaps,
} from "@/components/board/MoveHint";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { playUciLine } from "@/components/utils/uci";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";

const e4 = playUciLine(["e2e4", "e7e5"])!.parent;
const gaps: Gap[] = [
    { node: e4, san: "c5" },
    { node: e4.parent, san: "d4" },
];

const Arrows = ({ node }: { node: MovesTreeNode }) => (
    <output>
        {useArrows(node)
            .map(({ tone, to }) => `${tone} ${to}`)
            .join(" | ")}
    </output>
);

const Gaps = () => {
    useShowGaps(gaps);
    return null;
};

describe("Move arrows", () => {
    it("shows prepared moves, and only the gaps of this position", () => {
        render(
            <MoveHintProvider>
                <Gaps />
                <Arrows node={e4} />
            </MoveHintProvider>
        );
        expect(screen.getByRole("status")).toHaveTextContent(
            "prep 3,4 | gap 3,2"
        );
    });

    it("shows a move while its button is focused", () => {
        render(
            <MoveHintProvider>
                <HintButton node={e4} san="Nf6">
                    Nf6
                </HintButton>
                <Arrows node={e4} />
            </MoveHintProvider>
        );
        const button = screen.getByRole("button");

        fireEvent.focus(button);
        expect(screen.getByRole("status")).toHaveTextContent(
            "prep 3,4 | hint 2,5"
        );

        fireEvent.blur(button);
        expect(screen.getByRole("status")).toHaveTextContent("prep 3,4");
    });
});
