import {
    getLastFour,
    parseMove,
} from "@/components/utils/chessAlgebraicNotation";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { getOppositePlayer, getPositionKey } from "@/lib/chess";
import {
    ExplorerOptions,
    LichessResponse,
    Player,
    RepertoireFeedback,
} from "@/lib/types/types";
import { fetchExplorer } from "../../repertoire-utils";

type Hole = { node: MovesTreeNode; move: string; chance: number };
type Position = { node: MovesTreeNode; chance: number };

const MIN_GAMES = 5;
const MAX_HOLES = 10;

// Lichess allows one request at a time, so a big tree could take minutes
const MAX_POSITIONS = 60;

// Anything rarer than 1 in 1000 games isn't worth a request or a warning
const MIN_CHANCE = 1 / 1000;

const sumGames = ({
    white,
    draws,
    black,
}: Pick<LichessResponse, "white" | "draws" | "black">): number =>
    white + draws + black;

const getKey = (node: MovesTreeNode) => getPositionKey(node.getFEN());

/** Answers the repertoire has in each position where the user is to move. */
const collectAnswers = (color: Player, node: MovesTreeNode) => {
    let root = node;
    while (root.parent !== root) root = root.parent;

    const answers = new Map<string, MovesTreeNode[]>();
    const stack = [root];
    while (stack.length > 0) {
        const current = stack.pop()!;
        stack.push(...current.children);

        if (
            current.getCurrentPlayer() === color &&
            current.children.length > 0
        ) {
            const key = getKey(current);
            answers.set(key, [
                ...(answers.get(key) ?? []),
                ...current.children,
            ]);
        }
    }
    return answers;
};

/** The position after a move, without adding the move to the repertoire. */
const getKeyAfter = (node: MovesTreeNode, san: string) => {
    const [from, to, piece, board] = parseMove(san, node);
    const next = new MovesTreeNode(piece, from, to, board);
    next.parent = node;
    next.player = getOppositePlayer(node.player);
    return getKey(next);
};

/**
 * Finds popular replies that the repertoire has no answer to.
 *
 * The chance of a position counts only the moves of the opponent, as the user
 * always plays their own. Positions are checked from the most to the least
 * likely one, so the search can stop as soon as the remaining ones are too
 * unlikely to contain a hole worth showing.
 */
const findHoles = async (
    color: Player,
    start: MovesTreeNode,
    explorerOptions: Omit<ExplorerOptions, "fen">,
    signal?: AbortSignal
) => {
    const answers = collectAnswers(color, start);
    const checked = new Set<string>();
    let holes: Hole[] = [];

    let queue: Position[] = (
        start.getCurrentPlayer() === color ? start.children : [start]
    ).map((node) => ({ node, chance: 1 }));

    const takeMostLikely = () => {
        const next = queue.reduce((a, b) => (b.chance > a.chance ? b : a));
        queue = queue.filter((position) => position !== next);
        return next;
    };

    let isComplete = true;

    while (queue.length > 0) {
        const { node, chance } = takeMostLikely();

        // No later position can have a hole more likely than the listed ones
        if (
            holes.length === MAX_HOLES &&
            holes[MAX_HOLES - 1].chance >= chance
        ) {
            break;
        }

        // The same position can be reached with a different order of moves
        const key = getKey(node);
        if (checked.has(key)) continue;

        if (checked.size === MAX_POSITIONS) {
            isComplete = false;
            break;
        }

        let stats: LichessResponse;
        try {
            stats = await fetchExplorer(
                { ...explorerOptions, fen: node.getFEN() },
                signal
            );
        } catch (e) {
            // Show what was found so far, unless there is nothing to show
            if (checked.size === 0 || signal?.aborted) throw e;
            isComplete = false;
            break;
        }
        checked.add(key);

        const games = sumGames(stats);
        if (games < MIN_GAMES) continue;

        for (const move of stats.moves) {
            const moveChance = (chance * sumGames(move)) / games;
            if (moveChance < MIN_CHANCE) continue;

            const replies = answers.get(getKeyAfter(node, move.san));
            if (replies) {
                queue.push(
                    ...replies.map((reply) => ({
                        node: reply,
                        chance: moveChance,
                    }))
                );
            } else {
                holes.push({ node, move: move.san, chance: moveChance });
            }
        }

        holes = holes
            .toSorted((a, b) => b.chance - a.chance)
            .slice(0, MAX_HOLES);
    }

    return { holes, checkedPositions: checked.size, isComplete };
};

export const getFraction = (odds: number): string => {
    const limit = 2500;
    if (odds * limit < 1) return `less 1/${limit}`;

    let i = Math.max(1, Math.ceil(1 / odds));
    if (i > 1000) i -= i % 50;
    if (i > 100) i -= i % 10;
    return `1 in ${i}`;
};

export const getRepertoireFeedback = async (
    color: Player,
    currentNode: MovesTreeNode,
    explorerOptions: Omit<ExplorerOptions, "fen">,
    signal?: AbortSignal
): Promise<RepertoireFeedback> => {
    const { holes, ...rest } = await findHoles(
        color,
        currentNode,
        explorerOptions,
        signal
    );

    return {
        ...rest,
        lines: holes.map(({ node, move, chance }) => ({
            odds: getFraction(chance),
            line: getLastFour(move, node),
            move,
            fromNode: node,
        })),
    };
};
