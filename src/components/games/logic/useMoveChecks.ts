import { parseStockfishResponse } from "@/components/repertoire/stockfish/logic";
import { judgeMove, Verdict } from "@/components/repertoire/your-games/logic";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { parseStockfishLine } from "@/lib/hooks/logic/stockfish";
import { Engine, loadEngine } from "@/lib/hooks/useStockfish";
import { ParsedLine, Player } from "@/lib/types/types";
import { getPositionKey } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";
import { UsualLine } from "./gamePositions";
import { withNumber } from "./withNumber";

// The same as in a new repertoire, so both usually agree
const DEPTH = 15;

export type Mistake = {
    /** With its number, such as "2.Qh5" */
    move: string;
    best: string;
    verdict: Exclude<Verdict, "good">;
};

/** The same for a move in the same position, whatever order led there. */
export const getMoveKey = (move: MovesTreeNode) =>
    `${getPositionKey(move.parent.getFEN())} ${move.getUci()}`;

export const getOwnMoves = (node: MovesTreeNode, color: Player) =>
    node.getAllMoves().filter(({ player }) => player === color);

/** Finds the best move of a position, or scores only the given one. */
const createSearch = (engine: Engine) => {
    let onLine: (line: string) => void = () => {};
    engine.addMessageListener((line) => onLine(line));
    engine.postMessage("uci");

    return (node: MovesTreeNode, onlyMove?: string) =>
        new Promise<ParsedLine | null>((resolve) => {
            let latest: ParsedLine | null = null;
            onLine = (line) => {
                if (line.startsWith("bestmove")) resolve(latest);
                const parsed = parseStockfishLine(
                    line,
                    node.getCurrentPlayer()
                );
                if (parsed?.pv && parsed.score) latest = parsed;
            };
            engine.postMessage(`position fen ${node.getFEN()}`);
            engine.postMessage(
                `go depth ${DEPTH}${onlyMove ? ` searchmoves ${onlyMove}` : ""}`
            );
        });
};

const checkMove = async (
    search: ReturnType<typeof createSearch>,
    move: MovesTreeNode
): Promise<Mistake | null> => {
    const uci = move.getUci();
    const best = await search(move.parent);
    if (!best?.pv || !best.score || best.pv[0] === uci) return null;

    const played = await search(move.parent, uci);
    if (!played?.score) return null;

    const verdict = judgeMove(best.score, played.score, move.player);
    if (verdict === "good") return null;

    return {
        move: withNumber(move),
        best: parseStockfishResponse(best.pv[0], move.parent.board),
        verdict,
    };
};

/** Checks the user's moves in these lines with Stockfish, one by one. */
export const useMoveChecks = (lines: UsualLine[], color: Player) => {
    const moves = useMemo(
        () =>
            new Map(
                lines
                    .flatMap(({ node }) => getOwnMoves(node, color))
                    .map((move) => [getMoveKey(move), move])
            ),
        [lines, color]
    );

    // Results stay when the color changes, so going back doesn't start again
    const [results] = useState(() => new Map<string, Mistake | null>());
    const [, setFinished] = useState(0);
    const [hasFailed, setHasFailed] = useState(false);

    useEffect(() => {
        const unchecked = [...moves].filter(([key]) => !results.has(key));
        if (unchecked.length === 0) return;

        let isCancelled = false;
        let engine: Engine | null = null;

        const run = async () => {
            engine = await loadEngine();
            if (!engine) throw new Error("Stockfish isn't available");
            if (isCancelled) {
                engine.terminate?.();
                return;
            }

            const search = createSearch(engine);
            for (const [key, move] of unchecked) {
                const mistake = await checkMove(search, move);
                if (isCancelled) return;
                results.set(key, mistake);
                setFinished(results.size);
            }
            engine.terminate?.();
            engine = null;
        };

        run().catch((e) => {
            if (isCancelled) return;
            console.error("Checking moves failed:", e);
            setHasFailed(true);
        });

        return () => {
            isCancelled = true;
            engine?.terminate?.();
        };
    }, [moves, results]);

    const mistakes = new Map<string, Mistake>();
    let checked = 0;
    for (const key of moves.keys()) {
        const mistake = results.get(key);
        if (mistake !== undefined) checked++;
        if (mistake) mistakes.set(key, mistake);
    }

    return { mistakes, checked, total: moves.size, hasFailed };
};
