import RepertoireList from "@/components/repertoires-management/RepertoireList";
import { DbRepertoires } from "@/lib/types/backend-types";
import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { user } from "../../utils";

jest.mock("next/navigation", () => ({
    useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));
jest.mock("@/components/ui/AppHeader", () => ({
    __esModule: true,
    default: () => null,
}));
jest.mock("@/lib/actions/repertoire", () => ({}));

const sicilian = {
    id: "1",
    name: "Sicilian",
    visibility: "private" as const,
    hasAccess: [],
    source: "owned" as const,
    color: "white" as const,
};

const repertoires: DbRepertoires = {
    owned: [sicilian, { ...sicilian, id: "2", name: "French", color: "black" }],
    shared: [
        {
            id: "3",
            name: "Catalan",
            visibility: "private",
            source: "shared",
            owner: { nickname: "Dana", id: "user-2" },
            accessMode: "readonly",
            color: "white",
        },
    ],
    public: [],
};

const renderList = (allRepertoires = repertoires) =>
    act(async () => {
        render(
            <RepertoireList
                allRepertoires={allRepertoires}
                user={user}
                previews={Promise.resolve({})}
            />
        );
    });

const preview = () => screen.getByRole("complementary", { name: "Preview" });

describe("RepertoireList", () => {
    it("lists your repertoires by color, and others by whose they are", async () => {
        await renderList();

        expect(screen.getByRole("link", { name: "Sicilian" })).toHaveAttribute(
            "href",
            "/repertoire/1"
        );
        expect(screen.getByText("Playing Black")).toBeInTheDocument();
        expect(screen.getByText("Dana, view only")).toBeInTheDocument();
        expect(
            screen.getByText("There are no public repertoires.")
        ).toBeInTheDocument();
        // only your own have settings
        expect(screen.getAllByTestId("settings")).toHaveLength(2);
    });

    it("shows the repertoire you point at or tab to on the board", async () => {
        await renderList();
        expect(preview()).toHaveTextContent("Sicilian");

        await userEvent.hover(screen.getByRole("link", { name: "French" }));
        expect(preview()).toHaveTextContent("French");

        fireEvent.focus(screen.getByRole("link", { name: "Catalan" }));
        expect(preview()).toHaveTextContent("Catalan");
    });

    it("searches all of them at once", async () => {
        await renderList();
        const search = screen.getByRole("searchbox");

        await userEvent.type(search, "cata");
        expect(screen.getByRole("link", { name: "Catalan" })).toBeVisible();
        expect(screen.queryByRole("link", { name: "French" })).toBeNull();

        await userEvent.type(search, "xx");
        expect(
            screen.getByText('No repertoire matches "cataxx".')
        ).toBeVisible();
    });

    it("opens the form for a new repertoire from the button", async () => {
        await renderList();
        expect(screen.queryByText("Start a new repertoire")).toBeNull();

        await userEvent.click(
            screen.getByRole("button", { name: "New repertoire" })
        );
        expect(screen.getByText("Start a new repertoire")).toBeVisible();

        await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(screen.queryByText("Start a new repertoire")).toBeNull();
    });

    it("has the form open when you have no repertoire yet", async () => {
        await renderList({ owned: [], shared: [], public: [] });

        expect(screen.getByText("Start a new repertoire")).toBeVisible();
        expect(screen.queryByRole("searchbox")).toBeNull();
    });

    it("opens the settings of a repertoire in place of the list", async () => {
        await renderList();

        await userEvent.click(
            screen.getByRole("button", { name: "Settings for French" })
        );
        expect(screen.getByLabelText("Name")).toHaveValue("French");
        expect(preview()).toHaveTextContent("French");
    });
});
