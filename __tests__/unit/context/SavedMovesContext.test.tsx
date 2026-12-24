import { MovesTreeNode } from "@/components/utils/MovesTree";
import { playUciLine } from "@/components/utils/uci";
import { addMove, manageLeaves } from "@/lib/actions/move";
import { RepertoireProvider } from "@/lib/context/repertoire/RepertoireContext";
import {
    SavedMovesProvider,
    useSavedMoves,
} from "@/lib/context/saved-moves/SavedMovesContext";
import { getBaseDbRepertoire } from "@/lib/settings";
import { DbRepertoire } from "@/lib/types/backend-types";
import { act, renderHook } from "@testing-library/react";
import { ReactNode } from "react";

jest.mock("@/lib/actions/move", () => ({
    addMove: jest.fn(),
    manageLeaves: jest.fn(),
}));

const saveMove = jest.mocked(addMove);
const deleteMove = jest.mocked(manageLeaves);
const failure = { success: false, error: "No" } as const;

let moves: { current: NonNullable<ReturnType<typeof useSavedMoves>> };

const visit = (page: DbRepertoire) => {
    const { result, unmount } = renderHook(() => useSavedMoves()!, {
        wrapper: ({ children }: { children: ReactNode }) => (
            <RepertoireProvider repertoireId="1" repertoireData={page}>
                <SavedMovesProvider>{children}</SavedMovesProvider>
            </RepertoireProvider>
        ),
    });
    moves = result;
    return { unmount };
};
const loadPage = (canEdit = true): DbRepertoire => ({
    ...getBaseDbRepertoire("white"),
    canEdit,
});

const e4e5 = () => {
    const root = new MovesTreeNode();
    const e5 = playUciLine(["e2e4", "e7e5"], root)!;
    return [e5.parent, e5];
};

beforeEach(() => {
    jest.resetAllMocks();
    saveMove.mockResolvedValue({ success: true });
    deleteMove.mockResolvedValue({ success: true });
});

describe("Saving moves", () => {
    it("says nothing when a move is saved", async () => {
        const [e4] = e4e5();
        visit(loadPage());
        await act(() => moves.current.save(e4));

        expect(saveMove).toHaveBeenCalledWith("1", ["e2e4"]);
        expect(moves.current.error).toBeNull();
    });

    it("says which move wasn't saved, and saves it again", async () => {
        const [e4] = e4e5();
        saveMove.mockResolvedValueOnce(failure);
        visit(loadPage());
        await act(() => moves.current.save(e4));
        expect(moves.current.error).toContain("e4 wasn't saved.");

        await act(async () => moves.current.retry!());
        expect(saveMove).toHaveBeenCalledTimes(2);
        expect(moves.current.error).toBeNull();
    });

    it.each([
        [() => Promise.reject(new Error("offline")), "Check your connection"],
        [
            async () => ({ success: false as const, error: "Unauthorized" }),
            "You're logged out",
        ],
    ])("says what to do about it", async (respond, advice) => {
        const [e4] = e4e5();
        saveMove.mockImplementationOnce(respond);
        visit(loadPage());
        await act(() => moves.current.save(e4));

        expect(moves.current.error).toContain(advice);
    });

    it("forgets the error once a later move saves the whole line", async () => {
        const [e4, e5] = e4e5();
        saveMove.mockResolvedValueOnce(failure);
        visit(loadPage());
        await act(() => moves.current.save(e4));
        await act(() => moves.current.save(e5));

        expect(moves.current.error).toBeNull();
    });

    it("still says it after the browser's back button", async () => {
        const page = loadPage();
        const [e4] = e4e5();
        saveMove.mockResolvedValueOnce(failure);
        const { unmount } = visit(page);
        await act(() => moves.current.save(e4));
        unmount();

        visit(page);
        expect(moves.current.error).toContain("e4 wasn't saved.");
    });

    it("doesn't save what a visitor tries out", async () => {
        const [e4, e5] = e4e5();
        visit(loadPage(false));
        await act(() => moves.current.save(e4));
        await act(() => moves.current.remove(e5));

        expect(saveMove).not.toHaveBeenCalled();
        expect(deleteMove).not.toHaveBeenCalled();
        expect(e4.children).toEqual([]);
    });
});

describe("Deleting moves", () => {
    it("puts the move back when it wasn't deleted", async () => {
        const [e4, e5] = e4e5();
        deleteMove.mockResolvedValueOnce(failure);
        visit(loadPage());
        await act(() => moves.current.remove(e5));

        expect(e4.children).toEqual([e5]);
        expect(moves.current.error).toContain("e5 wasn't deleted.");

        await act(() => moves.current.remove(e5));
        expect(e4.children).toEqual([]);
        expect(moves.current.error).toBeNull();
    });

    it("stops asking to save a move that was deleted", async () => {
        const [e4] = e4e5();
        saveMove.mockResolvedValueOnce(failure);
        visit(loadPage());
        await act(() => moves.current.save(e4));
        await act(() => moves.current.remove(e4));

        expect(moves.current.error).toBeNull();
    });
});
