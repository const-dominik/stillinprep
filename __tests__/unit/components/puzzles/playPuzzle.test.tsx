import PuzzlePage from "@/components/puzzles/PuzzlePage";
import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { toLine } from "../../utils";

jest.mock("@/lib/actions/puzzles", () => ({}));
jest.mock("@/lib/actions/repertoire", () => ({}));
// the rest of the page needs the real one
jest.mock("@/lib/context/current-position/PositionContext", () =>
    jest.requireActual("@/lib/context/current-position/PositionContext")
);
jest.mock("next/navigation", () => ({
    useRouter: () => ({}),
    usePathname: () => "/puzzles",
}));

const REPLY_TIME = 500;

/** Shows a puzzle that starts at most three of your own moves from the end. */
const renderPuzzles = (white: string[], black: string[] = []) => {
    // the longest puzzles
    jest.spyOn(Math, "random").mockReturnValue(0.9);
    const paths = { white: white.map(toLine), black: black.map(toLine) };
    render(
        <PuzzlePage
            paths={paths}
            repertoires={[]}
            spacedData={{ puzzles: {} }}
        />
    );
};

const press = (name: RegExp) =>
    fireEvent.keyDown(screen.getByRole("button", { name }), { key: "Enter" });
const play = (from: string, to: string) => {
    press(new RegExp(`^${from} `));
    press(new RegExp(`^Move to ${to}`));
};
const waitForReply = () => act(() => jest.advanceTimersByTime(REPLY_TIME));
// the first one belongs to the drag and drop library
const message = () => screen.getAllByRole("status").at(-1)!;
const pieceOn = (square: string) =>
    screen.queryByAltText(new RegExp(` on ${square}$`));
const next = () => screen.getByRole("button", { name: "Next puzzle" });

beforeAll(() => {
    window.matchMedia ??= jest.fn().mockReturnValue({
        matches: false,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
    });
    Element.prototype.animate ??= jest.fn();
});
beforeEach(() => {
    jest.useFakeTimers();
});
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

it("plays the opponent's replies until your last move", () => {
    renderPuzzles(["e2e4 e7e5 g1f3 b8c6 f1b5"]);
    expect(message()).toHaveTextContent("What did you prepare here?");

    play("g1", "f3");
    expect(pieceOn("b8")).toBeInTheDocument();
    waitForReply();
    expect(pieceOn("b8")).not.toBeInTheDocument();
    expect(pieceOn("c6")).toHaveAccessibleName("black knight on c6");
    expect(next()).toBeDisabled();

    play("f1", "b5");
    expect(message()).toHaveTextContent("Correct");
    expect(next()).toBeEnabled();

    fireEvent.click(next());
    expect(message()).toHaveTextContent("You've solved every puzzle");
});

it("takes a wrong move back, and lets you try again", () => {
    renderPuzzles(["e2e4 e7e5 g1f3"]);

    play("d2", "d4");
    expect(message()).toHaveTextContent("not the move you prepared");
    expect(pieceOn("d2")).toBeInTheDocument();
    expect(pieceOn("d4")).not.toBeInTheDocument();

    play("g1", "f3");
    expect(message()).toHaveTextContent("Correct");
});

it("says when a move is another one you prepared", () => {
    renderPuzzles(["e2e4 e7e5 g1f3", "e2e4 e7e5 f1c4"]);

    // the first puzzle is about 2.Nf3
    play("f1", "c4");
    expect(message()).toHaveTextContent("Find the other move");
    expect(pieceOn("c4")).not.toBeInTheDocument();

    play("g1", "f3");
    expect(message()).toHaveTextContent("Correct");
});

it("asks for Black's moves, the first one too", () => {
    renderPuzzles([], ["e2e4 c7c5 g1f3 d7d6"]);
    expect(
        screen.getByRole("heading", { name: "Black to move" })
    ).toBeVisible();

    play("c7", "c5");
    waitForReply();
    expect(pieceOn("f3")).toHaveAccessibleName("white knight on f3");
    play("d7", "d6");
    expect(message()).toHaveTextContent("Correct");
});

it("counts the puzzles you solve in a row without a mistake", () => {
    renderPuzzles(["e2e4 e7e5 g1f3", "e2e4 c7c5 g1f3", "e2e4 e7e6 d2d4"]);

    play("g1", "f3");
    fireEvent.click(next());
    play("g1", "f3");
    expect(screen.getByText(/in a row/)).toHaveTextContent("2 in a row");

    fireEvent.click(next());
    play("a2", "a3");
    expect(screen.queryByText(/in a row/)).not.toBeInTheDocument();
    play("d2", "d4");
    expect(screen.queryByText(/in a row/)).not.toBeInTheDocument();
});

it("ignores moves for the opponent while the reply is on its way", () => {
    renderPuzzles(["e2e4 e7e5 g1f3 b8c6 f1b5"]);

    play("g1", "f3");
    press(/^a7 /);
    expect(screen.queryByRole("button", { name: /^Move to/ })).toBeNull();
    expect(message()).toHaveTextContent("What did you prepare here?");
});
