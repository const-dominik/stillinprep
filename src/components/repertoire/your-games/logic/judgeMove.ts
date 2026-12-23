import { Player, StockfishEval } from "@/lib/types/types";

export type Verdict = "good" | "inaccuracy" | "mistake" | "blunder";

export const verdictTexts: Record<Exclude<Verdict, "good">, string> = {
    inaccuracy: "an inaccuracy",
    mistake: "a mistake",
    blunder: "a blunder",
};

/**
 * How likely a player is to win, from -1 to 1. A pawn matters less when the
 * game is already decided, so moves are judged by this and not by the score.
 * The formula and the limits below are the ones Lichess uses.
 */
const getWinningChances = ({ type, value }: StockfishEval, player: Player) => {
    const score =
        type === "mate"
            ? Math.sign(value) * 1000
            : Math.max(-1000, Math.min(1000, value));
    const chances = 2 / (1 + Math.exp(-0.00368208 * score)) - 1;
    return player === "white" ? chances : -chances;
};

/** Judges a move by the score after it and the score of the best move. */
export const judgeMove = (
    best: StockfishEval,
    played: StockfishEval,
    player: Player
): Verdict => {
    const lost =
        getWinningChances(best, player) - getWinningChances(played, player);
    if (lost >= 0.3) return "blunder";
    if (lost >= 0.2) return "mistake";
    if (lost >= 0.1) return "inaccuracy";
    return "good";
};
