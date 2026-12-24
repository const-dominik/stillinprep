import { updateRepertoireField } from "@/lib/actions/repertoire";
import { RepertoireProvider } from "@/lib/context/repertoire/RepertoireContext";
import { useSaveSetting } from "@/lib/hooks/useSaveSetting";
import { getBaseDbRepertoire } from "@/lib/settings";
import { act, renderHook } from "@testing-library/react";
import { ReactNode } from "react";

jest.mock("@/lib/actions/repertoire", () => ({
    updateRepertoireField: jest.fn(),
}));
const update = jest.mocked(updateRepertoireField);

const renderSetting = (isOwner: boolean) => {
    const repertoire = { ...getBaseDbRepertoire("white"), isOwner };
    return renderHook(({ depth }) => useSaveSetting("depth", depth), {
        initialProps: { depth: "15" },
        wrapper: ({ children }: { children: ReactNode }) => (
            <RepertoireProvider repertoireId="1" repertoireData={repertoire}>
                {children}
            </RepertoireProvider>
        ),
    });
};

beforeEach(() => jest.resetAllMocks());

it("saves a changed setting, and says when that didn't work", async () => {
    update.mockResolvedValueOnce({ success: false, error: "No" });
    update.mockResolvedValueOnce({ success: true });
    const { result, rerender } = renderSetting(true);
    expect(update).not.toHaveBeenCalled();

    await act(async () => rerender({ depth: "16" }));
    expect(update).toHaveBeenCalledWith("1", "depth", "16");
    expect(result.current.error).toContain("The engine depth wasn't saved.");

    await act(() => result.current.retry());
    expect(result.current.error).toBeNull();
});

it("doesn't save the settings of someone else's repertoire", async () => {
    const { rerender } = renderSetting(false);
    await act(async () => rerender({ depth: "16" }));
    expect(update).not.toHaveBeenCalled();
});
