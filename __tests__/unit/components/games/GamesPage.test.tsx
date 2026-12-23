import GamesPage from "@/components/games/GamesPage";
import {
    fetchGames,
    PlayerNotFoundError,
} from "@/components/games/logic/fetchGames";
import { getOwnedLines } from "@/lib/actions/repertoire";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("next-auth/react", () => ({ signOut: jest.fn() }));
jest.mock("@/lib/actions/repertoire", () => ({ getOwnedLines: jest.fn() }));
jest.mock("@/components/games/logic/fetchGames", () => ({
    ...jest.requireActual("@/components/games/logic/fetchGames"),
    fetchGames: jest.fn(),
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
