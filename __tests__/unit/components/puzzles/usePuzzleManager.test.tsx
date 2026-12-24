import { usePuzzleManager } from "@/components/puzzles/logic";
import { saveSpacedRepetitionData } from "@/lib/actions/puzzles";
import { getRepertoire } from "@/lib/actions/repertoire";
import { DbRepertoire } from "@/lib/types/backend-types";
import { act, renderHook } from "@testing-library/react";
import { toLine } from "../../utils";

jest.mock("@/lib/actions/puzzles", () => ({
    saveSpacedRepetitionData: jest.fn(async () => ({ success: true })),
}));
jest.mock("@/lib/actions/repertoire", () => ({ getRepertoire: jest.fn() }));
const loadRepertoire = jest.mocked(getRepertoire);
const saveResults = jest.mocked(saveSpacedRepetitionData);

// one puzzle each: 2.Nf3, 2.c4 and 1...c5
const paths = {
    white: [toLine("e2e4 e7e5 g1f3"), toLine("d2d4 d7d5 c2c4")],
    black: [toLine("e2e4 c7c5")],
};
const option = (value: string) => ({ value, label: value });
const loaded = (lines: string[]) => ({
    success: true as const,
    value: { paths: lines.map(toLine), color: "white" } as DbRepertoire,
});

const setup = async (puzzles = {}) => {
    const spacedData = { puzzles };
    const { result } = renderHook(() => usePuzzleManager(paths, spacedData));
    await act(async () => {});
    return result;
};
type Manager = Awaited<ReturnType<typeof setup>>;

const getAnswer = (manager: Manager) =>
    manager.current.currentPuzzle!.targetNode.getAlgebraicNotation();
const getPositionId = (manager: Manager) =>
    manager.current.currentPuzzle!.startingNode.getMoveHash();
const solve = (manager: Manager) =>
    act(() => manager.current.handleFeedback("correct"));
const goOn = (manager: Manager) =>
    act(async () => manager.current.nextPuzzle());

/** The answers of all puzzles that are left, solving them on the way. */
const solveAll = async (manager: Manager) => {
    const answers: string[] = [];
    while (manager.current.feedback !== "done" && answers.length < 10) {
        answers.push(getAnswer(manager));
        solve(manager);
        await goOn(manager);
    }
    return answers.toSorted();
};

const getPositionIds = async () => {
    const manager = await setup();
    const ids: Record<string, string> = {};
    while (manager.current.feedback !== "done") {
        ids[getAnswer(manager)] = getPositionId(manager);
        await goOn(manager);
    }
    return ids;
};

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.useRealTimers());

describe("all repertoires", () => {
    it("asks each puzzle once, and saves nothing", async () => {
        const manager = await setup();

        expect(await solveAll(manager)).toEqual(["Nf3", "c4", "c5"]);
        expect(saveResults).not.toHaveBeenCalled();
    });

    it("goes to the next puzzle by itself when asked to", async () => {
        const manager = await setup();
        const first = getAnswer(manager);
        jest.useFakeTimers();
        act(() => manager.current.setAutoSkip(true));

        act(() => manager.current.handleFeedback("wrong"));
        act(() => jest.advanceTimersByTime(1000));
        expect(getAnswer(manager)).toBe(first);

        solve(manager);
        act(() => jest.advanceTimersByTime(1000));
        expect(getAnswer(manager)).not.toBe(first);
        expect(manager.current.feedback).toBe("go");
    });
});

describe("one repertoire", () => {
    it("only asks that one's moves", async () => {
        loadRepertoire.mockResolvedValue(loaded(["g1f3 d7d5 g2g3"]));
        const manager = await setup();
        await act(async () => manager.current.setMode("repertoire"));
        expect(manager.current.currentPuzzle).toBeNull();

        await act(async () => manager.current.setRepertoire(option("reti")));
        expect(loadRepertoire).toHaveBeenCalledWith("reti");
        expect(await solveAll(manager)).toEqual(["g3"]);
    });

    it("can load again after an error", async () => {
        jest.spyOn(console, "error").mockImplementationOnce(() => {});
        loadRepertoire
            .mockResolvedValueOnce({ success: false, error: "No" })
            .mockRejectedValueOnce(new Error("offline"))
            .mockResolvedValueOnce(loaded(["g1f3 d7d5 g2g3"]));
        const manager = await setup();
        await act(async () => {
            manager.current.setMode("repertoire");
            manager.current.setRepertoire(option("reti"));
        });
        expect(manager.current.feedback).toBe("error");

        await act(async () => manager.current.retry());
        expect(manager.current.feedback).toBe("error");

        await act(async () => manager.current.retry());
        expect(manager.current.feedback).toBe("go");
        expect(getAnswer(manager)).toBe("g3");
    });

    it("ignores a repertoire that loads after another was chosen", async () => {
        let finishSlow!: (response: ReturnType<typeof loaded>) => void;
        loadRepertoire.mockImplementation((id) =>
            id === "slow"
                ? new Promise((resolve) => {
                      finishSlow = resolve;
                  })
                : Promise.resolve(loaded(["g1f3 d7d5 g2g3"]))
        );
        const manager = await setup();
        await act(async () => {
            manager.current.setMode("repertoire");
            manager.current.setRepertoire(option("slow"));
        });
        expect(manager.current.puzzlesNotLoaded).toBe(true);

        await act(async () => manager.current.setRepertoire(option("quick")));
        await act(async () => finishSlow(loaded(["c2c4 e7e5 b1c3"])));
        expect(getAnswer(manager)).toBe("g3");
        expect(manager.current.puzzlesNotLoaded).toBe(false);
    });
});

describe("spaced repetition", () => {
    const review = (daysFromNow: number) => ({
        next_attempt: new Date(Date.now() + daysFromNow * 864e5).toISOString(),
        ease_factor: 2.5,
        interval: 1,
        repetition: 1,
    });

    it("asks what is due and what is new, not what comes later", async () => {
        const ids = await getPositionIds();
        const manager = await setup({
            [ids.Nf3]: review(-1),
            [ids.c4]: review(1),
        });
        await act(async () => manager.current.setMode("spaced"));

        expect(manager.current.spacedPuzzlesRemaining).toBe(2);
        expect(await solveAll(manager)).toEqual(["Nf3", "c5"]);
        expect(manager.current.spacedPuzzlesRemaining).toBe(0);
    });

    it("has nothing to do when nothing is due", async () => {
        const ids = await getPositionIds();
        const manager = await setup(
            Object.fromEntries(Object.values(ids).map((id) => [id, review(1)]))
        );
        await act(async () => manager.current.setMode("spaced"));

        expect(manager.current.spacedPuzzlesRemaining).toBe(0);
        expect(manager.current.feedback).toBe("done");
    });

    it("saves the mistakes of each puzzle on its own", async () => {
        const manager = await setup();
        await act(async () => manager.current.setMode("spaced"));

        const first = getPositionId(manager);
        act(() => manager.current.handleFeedback("wrong", first));
        act(() => manager.current.handleFeedback("other"));
        act(() => manager.current.handleFeedback("wrong", first));
        solve(manager);
        await goOn(manager);
        expect(saveResults).toHaveBeenLastCalledWith({ [first]: 2 });

        const second = getPositionId(manager);
        act(() =>
            manager.current.showMove(manager.current.currentPuzzle!.targetNode)
        );
        solve(manager);
        await goOn(manager);
        expect(saveResults).toHaveBeenLastCalledWith({ [second]: 3 });

        const third = getPositionId(manager);
        solve(manager);
        await goOn(manager);
        expect(saveResults).toHaveBeenLastCalledWith({ [third]: 0 });
        expect(manager.current.feedback).toBe("done");
    });

    it("doesn't count mistakes made in another mode", async () => {
        const manager = await setup();
        act(() =>
            manager.current.handleFeedback("wrong", getPositionId(manager))
        );
        await act(async () => manager.current.setMode("spaced"));

        await solveAll(manager);
        expect(
            saveResults.mock.calls.flatMap(([result]) => Object.values(result))
        ).toEqual([0, 0, 0]);
    });
});
