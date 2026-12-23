import ResultsRatio from "@/components/repertoire/movepopularity/ResultsRatio";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";

describe("ResultsRatio", () => {
    it("renders correct bars with proper percentages and titles", () => {
        render(<ResultsRatio white={35} draws={40} black={25} />);

        const white = screen.getByTitle("White won 35%");
        expect(white).toHaveStyle("flex-basis: 35%");
        expect(white).toHaveTextContent("35%");

        const draw = screen.getByTitle("Drawn 40%");
        expect(draw).toHaveStyle("flex-basis: 40%");
        expect(draw).toHaveTextContent("40%");

        const black = screen.getByTitle("Black won 25%");
        expect(black).toHaveStyle("flex-basis: 25%");
        expect(black).toHaveTextContent("25%");
    });

    it("hides label if percentage is below 25", () => {
        render(<ResultsRatio white={5} draws={15} black={80} />);

        expect(screen.getByTitle("White won 5%")).toHaveTextContent("");
        expect(screen.getByTitle("Drawn 15%")).toHaveTextContent("");
        expect(screen.getByTitle("Black won 80%")).toHaveTextContent("80%");
    });

    it("renders only the non-zero segments", () => {
        render(<ResultsRatio white={0} draws={49} black={51} />);

        expect(screen.queryByTitle(/White won/)).not.toBeInTheDocument();
        expect(screen.getByTitle("Drawn 49%")).toBeInTheDocument();
        expect(screen.getByTitle("Black won 51%")).toBeInTheDocument();
    });
});
