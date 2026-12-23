import GamesPage from "@/components/games/GamesPage";
import {
    fetchGames,
    PlayerNotFoundError,
} from "@/components/games/logic/fetchGames";
import {
    createRepertoireFromLines,
    getOwnedLines,
} from "@/lib/actions/repertoire";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("next-auth/react", () => ({ signOut: jest.fn() }));
jest.mock("@/lib/actions/repertoire", () => ({
    getOwnedLines: jest.fn(),
    createRepertoireFromLines: jest.fn(),
}));
const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("@/components/games/logic/fetchGames", () => ({
    ...jest.requireActual("@/components/games/logic/fetchGames"),
    fetchGames: jest.fn(),
}));

// Calls everything but 2.c3 the best move, and 2.c3 a blunder
jest.mock("@/lib/hooks/useStockfish", () => ({
    loadEngine: async () => {
        let listener: (line: string) => void;
        let fen = "";
        return {
            addMessageListener: (added: typeof listener) => (listener = added),
            terminate: () => {},
            postMessage: (command: string) => {
                if (command.startsWith("position")) fen = command;
                if (!command.startsWith("go")) return;
                const only = command.split("searchmoves ")[1];
                const best = fen.includes("PPPP1PPP/RNBQKBNR w")
                    ? "g1f3"
                    : "e2e4";
                setTimeout(() => {
                    listener(
                        `info depth 15 multipv 1 score cp ${only ? -300 : 30} pv ${only ?? best}`
                    );
                    listener("bestmove x");
                });
            },
        };
    },
}));

const lines = (...moves: [number, number, number, number][]) => [
    moves.map(([y, x, toY, toX]) => ({
        from: [y, x],
        to: [toY, toX],
        promotion: "x",
    })),
];

const check = async (username: string) => {
    const input = screen.getByLabelText("Lichess username");
    await userEvent.clear(input);
    await userEvent.type(input, username);
    await userEvent.click(
        screen.getByRole("button", { name: "Check my games" })
    );
};

beforeEach(() => jest.spyOn(console, "error").mockImplementation(() => {}));

it("shows problems next to the form", async () => {
    render(<GamesPage />);

    await check(" ");
    expect(screen.getByRole("alert")).toHaveTextContent(
        "Enter your Lichess username."
    );
    expect(fetchGames).not.toHaveBeenCalled();

    (fetchGames as jest.Mock).mockRejectedValue(new PlayerNotFoundError());
    await check("nobody");
    expect(await screen.findByRole("alert")).toHaveTextContent(
        'Lichess has no player called "nobody".'
    );
});

it("lists the gaps, links to them, and remembers the games", async () => {
    (getOwnedLines as jest.Mock).mockResolvedValue({
        success: true,
        // 1.e4 e5 2.Nf3
        value: [
            {
                id: "rep",
                name: "Open games",
                color: "white",
                lines: lines([6, 4, 4, 4], [1, 4, 3, 4], [7, 6, 5, 5]),
            },
        ],
    });
    (fetchGames as jest.Mock).mockResolvedValue([
        {
            url: "https://lichess.org/a",
            color: "white",
            opponent: "erin",
            points: 0,
            playedAt: 1,
            moves: ["e4", "c5", "Nf3"],
        },
        {
            url: "https://lichess.org/b",
            color: "white",
            opponent: "erin",
            points: 0,
            playedAt: 2,
            moves: ["e4", "???"],
        },
    ]);

    const { unmount } = render(<GamesPage />);
    await check("@dana");

    const link = await screen.findByRole("link", { name: /Add an answer/ });
    expect(link).toHaveAttribute(
        "href",
        "/repertoire/rep?line=e2e4&reply=c7c5"
    );
    expect(
        screen.getByRole("heading", { name: "You have no answer to 1...c5" })
    ).toBeVisible();
    expect(screen.getByText("1 point dropped")).toBeVisible();
    expect(
        screen.getByText("1 game with moves the app couldn't read")
    ).toBeVisible();
    expect(fetchGames).toHaveBeenLastCalledWith(
        { site: "lichess", username: "dana", speed: "all" },
        expect.anything(),
        expect.anything()
    );

    unmount();
    (fetchGames as jest.Mock).mockClear();
    render(<GamesPage />);
    expect(
        await screen.findByRole("link", { name: /Add an answer/ })
    ).toBeVisible();
    expect(screen.getByLabelText("Lichess username")).toHaveValue("dana");
    expect(fetchGames).not.toHaveBeenCalled();
});

it("builds a repertoire from the lines that were kept", async () => {
    (getOwnedLines as jest.Mock).mockResolvedValue({
        success: true,
        value: [],
    });
    (createRepertoireFromLines as jest.Mock).mockResolvedValue({
        success: true,
        value: { id: "new", name: "x" },
    });
    (fetchGames as jest.Mock).mockResolvedValue(
        ["e4 e5 Nf3", "e4 c5 c3"].flatMap((moves, line) =>
            [1, 2, 3].map((index) => ({
                url: `https://lichess.org/${line}${index}`,
                color: "white",
                opponent: "erin",
                points: 1,
                playedAt: index,
                moves: moves.split(" "),
            }))
        )
    );
    render(<GamesPage />);
    await check("dana");

    expect(
        await screen.findByRole("checkbox", {
            name: /1\.e4 c5 2\.c3 3 games 2\.c3 is a blunder: Nf3 is better\./,
        })
    ).toBeChecked();
    expect(screen.getByText("Stockfish checked every move.")).toBeVisible();
    await userEvent.click(
        screen.getByRole("button", { name: "Leave out 1 line with mistakes" })
    );
    await userEvent.click(
        screen.getByRole("button", { name: "Create with 1 line" })
    );
    expect(createRepertoireFromLines).toHaveBeenCalledWith({
        name: "What I play as White",
        color: "white",
        lines: [["e2e4", "e7e5", "g1f3"]],
    });
    expect(push).toHaveBeenCalledWith("/repertoire/new");
});
