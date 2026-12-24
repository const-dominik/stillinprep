import PuzzlePage from "@/components/puzzles/PuzzlePage";
import { saveSpacedRepetitionData } from "@/lib/actions/puzzles";
import { Line } from "@/lib/types/types";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

jest.mock("@/lib/actions/puzzles", () => ({
    saveSpacedRepetitionData: jest.fn(async () => ({ success: true })),
}));
jest.mock("@/lib/actions/repertoire", () => ({ getRepertoire: jest.fn() }));
// the rest of the page needs the real one
jest.mock("@/lib/context/current-position/PositionContext", () =>
    jest.requireActual("@/lib/context/current-position/PositionContext")
);
jest.mock("next/navigation", () => ({
    useRouter: () => ({}),
    usePathname: () => "/puzzles",
}));

// 1.e4 e5 2.Nf3
const white: Line[] = [
    [
        { from: [6, 4], to: [4, 4], promotion: "x" },
        { from: [1, 4], to: [3, 4], promotion: "x" },
        { from: [7, 6], to: [5, 5], promotion: "x" },
    ],
];

const show = () => screen.getByRole("button", { name: "Show the move" });
const arrows = (container: HTMLElement) =>
    container.querySelectorAll("polygon").length;

const renderPage = () =>
    render(
        <PuzzlePage
            paths={{ white, black: [] }}
            repertoires={[]}
            spacedData={{ puzzles: {} }}
        />
    );

beforeAll(() => {
    // the line can become two puzzles, in a random order: keep 2.Nf3 first
    jest.spyOn(Math, "random").mockReturnValue(0);
    window.matchMedia ??= jest.fn().mockReturnValue({
        matches: false,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
    });
});

it("shows the prepared move, which still has to be played", () => {
    const { container } = renderPage();
    expect(arrows(container)).toBe(0);

    fireEvent.click(show());
    expect(screen.getByText(/^You prepared Nf3\./)).toBeVisible();
    expect(arrows(container)).toBe(1);
    expect(show()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next puzzle" })).toBeDisabled();
});

it("doesn't keep the answer on the board for another set of puzzles", async () => {
    const { container } = renderPage();
    fireEvent.click(show());
    fireEvent.click(screen.getByLabelText(/Spaced repetition/));

    await waitFor(() => expect(show()).toBeEnabled());
    expect(arrows(container)).toBe(0);
});

it("counts a shown move as forgotten", async () => {
    renderPage();
    fireEvent.click(screen.getByLabelText(/Spaced repetition/));
    await waitFor(() => expect(show()).toBeEnabled());
    fireEvent.click(show());

    fireEvent.keyDown(screen.getByRole("button", { name: /g1 white knight/ }), {
        key: "Enter",
    });
    fireEvent.keyDown(screen.getByRole("button", { name: /to f3/ }), {
        key: "Enter",
    });
    expect(screen.getByText(/^Correct/)).toBeVisible();
    expect(show()).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Next puzzle" }));
    const [mistakes] = jest.mocked(saveSpacedRepetitionData).mock.calls[0];
    expect(Object.values(mistakes)).toEqual([3]);
});
