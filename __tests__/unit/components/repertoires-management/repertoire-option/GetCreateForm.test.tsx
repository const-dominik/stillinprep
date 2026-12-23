import GetCreateForm from "@/components/repertoires-management/repertoire-option/GetCreateForm";
import { createRepertoire } from "@/lib/actions/repertoire";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const pushMock = jest.fn();

jest.mock("next/navigation", () => ({
    useRouter: () => ({
        push: pushMock,
    }),
}));

jest.mock("@/lib/actions/repertoire", () => ({
    createRepertoire: jest.fn(),
}));

describe("GetCreateForm", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    const interactions = [
        {
            label: "via Enter key",
            interact: async (input: HTMLElement) => {
                await userEvent.type(input, "test repertoire{enter}");
            },
        },
        {
            label: "via Create button click",
            interact: async (input: HTMLElement) => {
                await userEvent.type(input, "test repertoire");
                const button = screen.getByText("Create repertoire");
                await userEvent.click(button);
            },
        },
    ];

    test.each(interactions)(
        "adds a repertoire $label",
        async ({ interact }) => {
            (createRepertoire as jest.Mock).mockResolvedValue({
                success: true,
                value: {
                    id: "mock-id",
                    name: "test repertoire",
                },
            });

            render(<GetCreateForm />);
            const input = screen.getByLabelText("Name it after the opening");
            await interact(input);

            expect(createRepertoire).toHaveBeenCalledWith(
                "test repertoire",
                "white"
            );
            expect(pushMock).toHaveBeenCalledWith("/repertoire/mock-id");
        }
    );

    it("creates a repertoire for the chosen color", async () => {
        (createRepertoire as jest.Mock).mockResolvedValue({
            success: true,
            value: { id: "mock-id", name: "Nimzo" },
        });
        render(<GetCreateForm />);

        await userEvent.click(screen.getByRole("button", { name: "Black" }));
        await userEvent.type(
            screen.getByLabelText("Name it after the opening"),
            "Nimzo{enter}"
        );

        expect(createRepertoire).toHaveBeenCalledWith("Nimzo", "black");
    });

    it("says so when the repertoire can't be created", async () => {
        (createRepertoire as jest.Mock).mockRejectedValue(new Error("db"));
        render(<GetCreateForm />);

        await userEvent.type(
            screen.getByLabelText("Name it after the opening"),
            "Nimzo{enter}"
        );

        expect(await screen.findByRole("alert")).toBeTruthy();
        expect(pushMock).not.toHaveBeenCalled();
    });

    it("doesn't try to create repertoire with empty/whitespace string name", async () => {
        render(<GetCreateForm />);

        const input = screen.getByLabelText("Name it after the opening");

        await userEvent.click(input);
        await userEvent.keyboard("{enter}");

        expect(createRepertoire).not.toHaveBeenCalled();

        await userEvent.type(input, "     {enter}");
        expect(createRepertoire).not.toHaveBeenCalled();
    });

    it("blocks creating more repertoires when waiting for creation", async () => {
        render(<GetCreateForm />);

        (createRepertoire as jest.Mock).mockResolvedValue(
            new Promise((res) => {
                const response = {
                    success: true,
                    value: {
                        id: "mock-id",
                        name: "test repertoire",
                    },
                };
                setTimeout(() => res(response), 2000);
            })
        );

        const input = screen.getByLabelText("Name it after the opening");

        await userEvent.type(input, "test");
        const button = screen.getByText("Create repertoire");

        for (let i = 0; i < 10; i++) {
            await userEvent.click(button);
        }

        expect(createRepertoire).toHaveBeenCalledTimes(1);
    });

    it("doesn't pull you back if you left while it was being created", async () => {
        let finish: (value: unknown) => void = () => {};
        (createRepertoire as jest.Mock).mockReturnValue(
            new Promise((resolve) => (finish = resolve))
        );
        const { unmount } = render(<GetCreateForm />);
        await userEvent.type(
            screen.getByLabelText("Name it after the opening"),
            "Nimzo{enter}"
        );

        unmount();
        await act(async () =>
            finish({ success: true, value: { id: "mock-id", name: "Nimzo" } })
        );

        expect(pushMock).not.toHaveBeenCalled();
    });
});
