import Demo from "@/components/landing/Demo";
import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";

const step = (name: RegExp) => screen.getByRole("button", { name });

describe("Demo component", () => {
    beforeEach(() => {
        jest.useFakeTimers();
        window.matchMedia = jest.fn().mockReturnValue({ matches: false });
        // jsdom has no layout, so nothing to scroll
        Element.prototype.scrollBy = jest.fn();
    });

    afterEach(() => jest.useRealTimers());

    const renderDemo = () => {
        const { container } = render(<Demo>Intro</Demo>);
        // each move is scheduled once the one before it is on the board
        for (let i = 0; i < 12; i++) act(() => jest.advanceTimersByTime(300));
        return () => container.querySelector(".timer");
    };

    it("moves on to the next step when the timer ends", () => {
        const getTimer = renderDemo();
        expect(step(/Look up any position/)).toHaveAttribute(
            "aria-pressed",
            "true"
        );

        fireEvent.animationEnd(getTimer()!);

        expect(step(/Find the holes/)).toHaveAttribute("aria-pressed", "true");
    });

    it("stops once a step is picked, until it's played again", () => {
        const getTimer = renderDemo();

        fireEvent.click(step(/Look up any position/));
        expect(getTimer()).toBeNull();

        fireEvent.click(step(/^Play$/));
        expect(getTimer()).not.toBeNull();
        expect(step(/^Pause$/)).toBeInTheDocument();
    });
});
