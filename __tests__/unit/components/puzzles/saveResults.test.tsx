import { usePuzzleManager } from "@/components/puzzles/logic";
import { saveSpacedRepetitionData } from "@/lib/actions/puzzles";
import { Line } from "@/lib/types/types";
import { act, renderHook } from "@testing-library/react";

jest.mock("@/lib/actions/puzzles", () => ({
    saveSpacedRepetitionData: jest.fn(),
}));
jest.mock("@/lib/actions/repertoire", () => ({ getRepertoire: jest.fn() }));
const saveResults = jest.mocked(saveSpacedRepetitionData);

const move = (from: [number, number], to: [number, number]) => ({
    from,
    to,
    promotion: "x",
});
// 1.e4 e5 2.Nf3 and 1.d4 d5 2.c4
const white: Line[] = [
    [move([6, 4], [4, 4]), move([1, 4], [3, 4]), move([7, 6], [5, 5])],
    [move([6, 3], [4, 3]), move([1, 3], [3, 3]), move([6, 2], [4, 2])],
];
const paths = { white, black: [] };
const spacedData = { puzzles: {} };

const solveNext = async (manager: {
    current: ReturnType<typeof usePuzzleManager>;
}) => {
    act(() => manager.current.handleFeedback("correct"));
    await act(async () => manager.current.nextPuzzle());
};

it("sends results that weren't saved again, once", async () => {
    saveResults.mockResolvedValueOnce({ success: false, error: "No" });
    saveResults.mockResolvedValue({ success: true });
    const { result } = renderHook(() => usePuzzleManager(paths, spacedData));
    await act(async () => result.current.setMode("spaced"));

    await solveNext(result);
    const [first] = saveResults.mock.calls[0];
    expect(Object.keys(first).length).toBeGreaterThan(0);
    expect(result.current.saveError).toContain("wasn't saved");

    await act(async () => result.current.saveAgain());
    expect(saveResults.mock.calls[1][0]).toEqual(first);
    expect(result.current.saveError).toBeNull();

    await act(async () => result.current.saveAgain());
    expect(saveResults).toHaveBeenCalledTimes(2);
});
