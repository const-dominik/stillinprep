import { judgeMove } from "@/components/repertoire/your-games/logic/judgeMove";
import { StockfishEval } from "@/lib/types/types";

const cp = (value: number): StockfishEval => ({ type: "cp", value });
const mate = (value: number): StockfishEval => ({ type: "mate", value });

it("judges moves by how much they hurt the chances to win", () => {
    expect(judgeMove(cp(30), cp(10), "white")).toBe("good");
    expect(judgeMove(cp(30), cp(-40), "white")).toBe("inaccuracy");
    expect(judgeMove(cp(30), cp(-100), "white")).toBe("mistake");
    expect(judgeMove(cp(30), cp(-200), "white")).toBe("blunder");
    // still completely winning
    expect(judgeMove(cp(900), cp(700), "white")).toBe("good");
    expect(judgeMove(cp(0), mate(-3), "white")).toBe("blunder");
});

it("sees scores from Black's side for Black", () => {
    expect(judgeMove(cp(-30), cp(200), "black")).toBe("blunder");
    expect(judgeMove(cp(30), cp(-200), "black")).toBe("good");
});
