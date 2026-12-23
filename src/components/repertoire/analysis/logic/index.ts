import { getLastFour } from "@/components/utils/chessAlgebraicNotation";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import {
    ExplorerOptions,
    FeedbackLine,
    LichessResponse,
    Player,
} from "@/lib/types/types";
import { fetchExplorer } from "../../repertoire-utils";

type LineStats = [line: string, count: number, node: MovesTreeNode];

const MIN_GAMES = 5;

// Lichess allows one request at a time, so a big tree could take minutes
const MAX_POSITIONS = 60;

const sumGames = ({
    white,
    draws,
    black,
}: Pick<LichessResponse, "white" | "draws" | "black">): number =>
    white + draws + black;

// Lichess writes castling with letters, and this app with zeros
const normalizeSan = (san: string) => san.replaceAll("O", "0");

/**
 * Finds popular replies that the repertoire has no answer to, starting from
 * positions where the opponent is to move.
 */
const getRepertoireFeedback = async (
    subTree: MovesTreeNode,
    explorerOptions: Omit<ExplorerOptions, "fen">,
    budget: { positions: number },
    signal?: AbortSignal
): Promise<LineStats[]> => {
    const holes: LineStats[] = [];
    let allGames = 0;

    // Breadth first, so the budget goes to the most common positions
    const queue: { node: MovesTreeNode; line: string }[] = [
        { node: subTree, line: subTree.getAlgebraicNotation() },
    ];

    while (queue.length > 0 && budget.positions > 0) {
        const { node, line } = queue.shift()!;
        budget.positions--;

        let stats: LichessResponse;
        try {
            stats = await fetchExplorer(
                { ...explorerOptions, fen: node.getFEN() },
                signal
            );
        } catch (e) {
            // Show what was found so far, unless there is nothing to show
            if (node === subTree || signal?.aborted) throw e;
            break;
        }

        const games = sumGames(stats);
        if (node === subTree) allGames = games;
        if (games < MIN_GAMES) continue;

        for (const move of stats.moves) {
            const child = node.children.find(
                (child) =>
                    child.getAlgebraicNotation() === normalizeSan(move.san)
            );

            if (!child || child.children.length === 0) {
                holes.push([`${line} ${move.san}`, sumGames(move), node]);
                continue;
            }

            for (const answer of child.children) {
                queue.push({
                    node: answer,
                    line: `${line} ${move.san} ${answer.getAlgebraicNotation()}`,
                });
            }
        }
    }

    return holes
        .toSorted(([, a], [, b]) => b - a)
        .map(([line, count, node]) => [
            line.replace(/^root /, ""),
            count / allGames,
            node,
        ]);
};

export const getFeedback = async (
    color: Player,
    subTree: MovesTreeNode,
    explorerOptions: Omit<ExplorerOptions, "fen">,
    signal?: AbortSignal
): Promise<LineStats[]> => {
    const budget = { positions: MAX_POSITIONS };

    if (subTree.getCurrentPlayer() !== color) {
        return getRepertoireFeedback(subTree, explorerOptions, budget, signal);
    }

    const lines: LineStats[] = [];
    for (const child of subTree.children) {
        lines.push(
            ...(await getRepertoireFeedback(
                child,
                explorerOptions,
                budget,
                signal
            ))
        );
    }

    return lines.toSorted(([, a], [, b]) => b - a);
};

export const getFraction = (odds: number): string => {
    const limit = 2500;
    if (odds * limit < 1) return `less 1/${limit}`;

    let i = Math.max(1, Math.ceil(1 / odds));
    if (i > 1000) i -= i % 50;
    if (i > 100) i -= i % 10;
    return `1 in ${i}`;
};

export const getLastMove = (moves: string): string => {
    const movesArr = moves.trim().split(/\s+/);
    return movesArr[movesArr.length - 1] || "";
};

export const getFeedbackLines = async (
    color: Player,
    currentNode: MovesTreeNode,
    explorerOptions: Omit<ExplorerOptions, "fen">,
    signal?: AbortSignal
): Promise<FeedbackLine[]> => {
    const feedback = await getFeedback(
        color,
        currentNode,
        explorerOptions,
        signal
    );
    const newLines = feedback.map<FeedbackLine>(([moves, odds, node]) => {
        return {
            odds: getFraction(odds),
            line: getLastFour(moves, node),
            fromNode: node,
        };
    });
    return newLines;
};
