import { playUciLine } from "@/components/utils/uci";
import { useStockfish } from "@/lib/hooks/useStockfish";
import { act, renderHook, waitFor } from "@testing-library/react";

let say: (line: string) => void;
const postMessage = jest.fn();

afterEach(() => jest.restoreAllMocks());

beforeEach(() => {
    postMessage.mockClear();
    window.Stockfish = async () => ({
        postMessage,
        addMessageListener: (listener) => (say = listener),
        terminate: () => {},
    });
    // the script never loads here
    const append = document.body.appendChild.bind(document.body);
    jest.spyOn(document.body, "appendChild").mockImplementation((node) => {
        if (!(node instanceof HTMLScriptElement)) return append(node);
        setTimeout(() => node.onload?.(new Event("load")));
        return node;
    });
});

const searches = () =>
    postMessage.mock.calls
        .map(([line]) => line)
        .filter((line) => /^go/.test(line));

const start = async (moveToCheck?: string) => {
    const node = playUciLine(["e2e4"])!; // Black to move
    const { result } = renderHook(() => useStockfish(node, 10, moveToCheck));
    await waitFor(() => expect(searches()).toEqual(["go depth 10"]));
    act(() => {
        say("info depth 10 multipv 1 score cp -20 nodes 1 pv e7e5 g1f3");
        say("info depth 10 multipv 2 score cp -30 nodes 1 pv c7c5 g1f3");
        say("bestmove e7e5");
    });
    return result;
};

it("scores a move that isn't among the best with a second search", async () => {
    const result = await start("g7g5");
    expect(searches().at(-1)).toBe("go depth 10 searchmoves g7g5");
    expect(result.current.multiPV).toHaveLength(2);
    expect(result.current.checkedMove).toBeNull();

    act(() => {
        say("info depth 10 multipv 1 score cp -170 nodes 1 pv g7g5 d2d4");
        say("bestmove g7g5");
    });
    expect(result.current.multiPV).toHaveLength(2);
    expect(result.current.checkedMove).toEqual({
        uci: "g7g5",
        best: { type: "cp", value: 20 },
        score: { type: "cp", value: 170 },
    });
});

it("doesn't search again for a move it already scored", async () => {
    const result = await start("c7c5");
    expect(searches()).toHaveLength(1);
    expect(result.current.checkedMove?.score.value).toBe(30);
});

it("checks nothing when there is no usual move", async () => {
    const result = await start();
    expect(searches()).toHaveLength(1);
    expect(result.current.checkedMove).toBeNull();
});
