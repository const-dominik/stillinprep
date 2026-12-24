import DeleteMove from "@/components/repertoire/history/DeleteMove";
import { manageLeaves } from "@/lib/actions/move";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { create_e4_e5_Nf3, TestProviders } from "../../../utils";

jest.mock("@/lib/actions/move", () => ({
    manageLeaves: jest.fn(async () => ({ success: true })),
}));

describe("DeleteMove component", () => {
    it("asks first, then deletes the current move and what follows", async () => {
        const [e4, e5] = create_e4_e5_Nf3();
        const setLine = jest.fn();
        render(
            <TestProviders current={e5}>
                <DeleteMove setLine={setLine} />
            </TestProviders>
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Delete e5 and the moves after it",
            })
        );
        expect(
            await screen.findByText(
                "Delete e5 and every move after it? You can't undo this."
            )
        ).toBeInTheDocument();
        expect(manageLeaves).not.toHaveBeenCalled();

        fireEvent.click(await screen.findByText("Delete moves"));

        await waitFor(() => expect(setLine).toHaveBeenCalledWith(e4));
        expect(manageLeaves).toHaveBeenCalledTimes(1);
        expect(e4.children).toHaveLength(0);
    });

    it("goes back to the move when it wasn't deleted", async () => {
        jest.mocked(manageLeaves).mockRejectedValueOnce(new Error("offline"));
        const [e4, e5] = create_e4_e5_Nf3();
        const setLine = jest.fn();
        render(
            <TestProviders current={e5}>
                <DeleteMove setLine={setLine} />
            </TestProviders>
        );

        fireEvent.click(screen.getByRole("button", { name: /^Delete e5/ }));
        fireEvent.click(await screen.findByText("Delete moves"));

        await waitFor(() => expect(setLine).toHaveBeenLastCalledWith(e5));
        expect(e4.children).toEqual([e5]);
    });

    it("has nothing to delete at the start of the game", () => {
        const [e4] = create_e4_e5_Nf3();
        render(
            <TestProviders current={e4.parent}>
                <DeleteMove setLine={jest.fn()} />
            </TestProviders>
        );

        expect(
            screen.getByRole("button", { name: "Delete a move" })
        ).toBeDisabled();
    });
});
