import {
    fetchGames,
    PlayerNotFoundError,
} from "@/components/repertoire/your-games/logic/fetchGames";
import YourGames from "@/components/repertoire/your-games/YourGames";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { deleteGameStats, saveGameStats } from "@/lib/actions/yourGames";
import { GameStatsProvider } from "@/lib/context/game-stats/GameStatsContext";
import { useStockfishContext } from "@/lib/context/stockfish/StockfishContext";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TestProviders } from "../../../utils";

jest.mock("@/lib/context/stockfish/StockfishContext", () => ({
    useStockfishContext: jest.fn(),
}));
jest.mock("@/lib/actions/yourGames", () => ({
    saveGameStats: jest.fn(async () => ({ success: true })),
    deleteGameStats: jest.fn(async () => ({ success: true })),
}));
jest.mock("@/components/repertoire/your-games/logic/fetchGames", () => ({
    ...jest.requireActual(
        "@/components/repertoire/your-games/logic/fetchGames"
    ),
    fetchGames: jest.fn(),
}));

const root = new MovesTreeNode();
const cp = (value: number) => ({ type: "cp", value });

const show = () =>
    render(
        <TestProviders current={root}>
            <GameStatsProvider saved={null}>
                <YourGames />
            </GameStatsProvider>
        </TestProviders>
    );

const open = () =>
    userEvent.click(screen.getByRole("button", { name: "Load your games" }));
const load = () =>
    userEvent.click(screen.getByRole("button", { name: "Load games" }));

const play = (count: number, moves: string[]) =>
    Array.from({ length: count }, () => ({ color: "white", points: 1, moves }));

beforeEach(() => {
    (saveGameStats as jest.Mock).mockClear();
    (fetchGames as jest.Mock).mockReset();
    jest.spyOn(console, "error").mockImplementation(() => {});
    (useStockfishContext as jest.Mock).mockReturnValue({
        multiPV: [
            {
                nodeId: root.getMoveHash(),
                line: { pv: ["e2e4"], score: cp(30) },
            },
        ],
        checkedMove: { uci: "g2g4", best: cp(30), score: cp(-110) },
    });
});

it("counts games from both sites together and judges the usual move", async () => {
    (fetchGames as jest.Mock).mockImplementation(async ({ site }) =>
        site === "lichess" ? play(3, ["g4", "d5"]) : play(3, ["g4", "e5"])
    );
    const { unmount } = show();
    await open();
    await userEvent.type(screen.getByLabelText("Lichess username"), "@dana");
    await userEvent.type(screen.getByLabelText("Chess.com username"), "dana2");
    await load();

    expect(await screen.findByText("It's a mistake")).toBeVisible();
    expect(screen.getByText("6 games, you scored 100%")).toBeVisible();
    expect(
        (fetchGames as jest.Mock).mock.calls.map(([query]) => query)
    ).toEqual([
        { site: "lichess", username: "dana", speed: "all" },
        { site: "chesscom", username: "dana2", speed: "all" },
    ]);

    expect(saveGameStats).toHaveBeenCalledTimes(1);
    expect((saveGameStats as jest.Mock).mock.calls[0][0]).toMatchObject({
        lichess: "dana",
        chesscom: "dana2",
        white: { games: 6 },
        black: { games: 0 },
    });

    // as the back button does, with the data the page was loaded with
    unmount();
    show();
    expect(screen.getByText("6 games, you scored 100%")).toBeVisible();

    await userEvent.click(
        screen.getByRole("button", { name: "Choose your games" })
    );
    expect(screen.getByLabelText("Chess.com username")).toHaveValue("dana2");
    await userEvent.click(screen.getByRole("button", { name: "Forget games" }));
    expect(deleteGameStats).toHaveBeenCalled();
    expect(
        screen.getByRole("button", { name: "Load your games" })
    ).toBeVisible();
});

it("explains what went wrong, and keeps nothing", async () => {
    (fetchGames as jest.Mock).mockImplementation(async ({ site }) => {
        if (site === "chesscom") throw new PlayerNotFoundError();
        return play(3, ["g4"]);
    });
    show();
    await open();
    await load();
    expect(screen.getByRole("alert")).toHaveTextContent(
        "Enter at least one username."
    );

    await userEvent.type(screen.getByLabelText("Lichess username"), "dana");
    await userEvent.type(screen.getByLabelText("Chess.com username"), "nobody");
    await load();
    expect(await screen.findByRole("alert")).toHaveTextContent(
        'Chess.com has no player called "nobody".'
    );
    expect(saveGameStats).not.toHaveBeenCalled();
});

it("says so when the server doesn't save the counts", async () => {
    (fetchGames as jest.Mock).mockResolvedValue(play(6, ["g4", "d5"]));
    (saveGameStats as jest.Mock).mockRejectedValueOnce(new Error("offline"));
    show();
    await open();
    await userEvent.type(screen.getByLabelText("Lichess username"), "dana");
    await load();
    expect(await screen.findByRole("alert")).toHaveTextContent(
        "The change wasn't saved."
    );
    expect(screen.getByRole("button", { name: "Load games" })).toBeEnabled();
});
