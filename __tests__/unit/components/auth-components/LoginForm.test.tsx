import LoginForm from "@/components/auth-forms/LoginForm";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

jest.mock("next-auth/react", () => ({
    signIn: jest.fn(),
}));

jest.mock("next/navigation", () => ({
    useSearchParams: jest.fn(),
    useRouter: jest.fn(),
}));

const replace = jest.fn();

describe("LoginForm", () => {
    beforeEach(() => {
        (useRouter as jest.Mock).mockReturnValue({
            replace,
            refresh: jest.fn(),
        });
        (useSearchParams as jest.Mock).mockReturnValue({
            get: () => null,
        });
    });

    it("renders login form", () => {
        render(<LoginForm />);
        expect(
            screen.getByRole("button", { name: "Log in" })
        ).toBeInTheDocument();
        expect(screen.getByLabelText("Nickname or email")).toBeInTheDocument();
        expect(screen.getByLabelText("Password")).toBeInTheDocument();
        expect(screen.getByText("Continue with Google")).toBeInTheDocument();
        expect(screen.getByText("Continue with GitHub")).toBeInTheDocument();
    });

    it("shows validation errors on empty submit", async () => {
        render(<LoginForm />);
        fireEvent.click(screen.getByRole("button", { name: "Log in" }));

        await waitFor(() => {
            expect(
                screen.getByText("Nickname or email is required.")
            ).toBeInTheDocument();
            expect(
                screen.getByText("Password is required.")
            ).toBeInTheDocument();
        });
    });

    it("shows error on failed login", async () => {
        (signIn as jest.Mock).mockResolvedValue({
            ok: false,
            error: "Credentials are invalid.",
            code: "invalidCredentials",
        });

        render(<LoginForm />);

        fireEvent.change(screen.getByLabelText("Nickname or email"), {
            target: { value: "user@example.com" },
        });
        fireEvent.change(screen.getByLabelText("Password"), {
            target: { value: "password123" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Log in" }));

        await waitFor(() => {
            expect(
                screen.getByText("Credentials are invalid.")
            ).toBeInTheDocument();
        });
    });

    it("opens repertoires on successful login", async () => {
        (signIn as jest.Mock).mockResolvedValue({
            ok: true,
            error: null,
        });

        render(<LoginForm />);
        fireEvent.change(screen.getByLabelText("Nickname or email"), {
            target: { value: "user@example.com" },
        });
        fireEvent.change(screen.getByLabelText("Password"), {
            target: { value: "password123" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Log in" }));

        await waitFor(() => {
            expect(replace).toHaveBeenCalledWith("/repertoire");
        });
    });
});
