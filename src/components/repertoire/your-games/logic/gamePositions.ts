import { MovesTreeNode } from "@/components/utils/MovesTree";
import { playSanMove } from "@/components/utils/pgn";
import { playUciLine } from "@/components/utils/uci";
import { MAX_REACHED_MOVES, MIN_POSITION_GAMES } from "@/lib/schema";
import { ColorStats, Player, ReachedMove } from "@/lib/types/types";
import { getPositionKey } from "@/lib/utils";
import { Game } from "./types";

const keyOf = (node: MovesTreeNode) => getPositionKey(node.getFEN());

type Step = { node: MovesTreeNode; key: string; next: Map<string, Step> };

/** Replays games in one tree, as most of them share their first moves. */
const createReplay = () => {
    const toStep = (node: MovesTreeNode): Step => ({
        node,
        key: keyOf(node),
        next: new Map(),
    });
    const start = toStep(new MovesTreeNode());

    return (moves: string[]) => {
        const steps = [start];
        for (const san of moves) {
            const { node, next } = steps.at(-1)!;
            let step = next.get(san);
            if (!step) {
                const played = playSanMove(node, san);
                if (!played) break;
                step = toStep(played);
                next.set(san, step);
            }
            steps.push(step);
        }
        return steps;
    };
};

/**
 * Counts how many games of one color reached each move, and keeps the moves
 * that led to a common position. A position's games are added up over every
 * order of moves that leads to it.
 */
export const countMoves = (games: Game[], color: Player): ColorStats => {
    const replay = createReplay();
    const own = games.filter((game) => game.color === color);
    const reached = new Map<Step, { games: number; points: number }>();
    const positionGames = new Map<string, number>();
    let unreadableGames = 0;

    for (const { moves, points } of own) {
        const steps = replay(moves);
        if (steps.length <= moves.length) unreadableGames++;

        // Repeated positions don't make a game count twice
        const seen = new Set([steps[0].key]);
        for (const step of steps.slice(1)) {
            if (seen.has(step.key)) continue;
            seen.add(step.key);

            const counts = reached.get(step) ?? { games: 0, points: 0 };
            reached.set(step, {
                games: counts.games + 1,
                points: counts.points + points,
            });
            positionGames.set(step.key, (positionGames.get(step.key) ?? 0) + 1);
        }
    }

    return {
        games: own.length,
        unreadableGames,
        moves: [...reached]
            .filter(
                ([{ key }]) => positionGames.get(key)! >= MIN_POSITION_GAMES
            )
            .toSorted(([, a], [, b]) => b.games - a.games)
            .slice(0, MAX_REACHED_MOVES)
            .map(([{ node }, counts]) => ({
                line: node.getAllMoves().map((move) => move.getUci()),
                ...counts,
            })),
    };
};

export type PlayedMove = {
    san: string;
    uci: string;
    games: number;
    points: number;
};
export type GamePosition = {
    /** Games that reached this position, by any order of moves */
    games: number;
    /** Moves that led to other common positions, the most played first */
    moves: PlayedMove[];
};

/** Adds up the counts of moves for each position, whatever led to it. */
export const getPositions = (
    reachedMoves: ReachedMove[]
): Map<string, GamePosition> => {
    const start = new MovesTreeNode();
    const positions = new Map<string, GamePosition>();
    const getPosition = (node: MovesTreeNode) => {
        const key = keyOf(node);
        const position = positions.get(key) ?? { games: 0, moves: [] };
        positions.set(key, position);
        return position;
    };

    for (const { line, games, points } of reachedMoves) {
        const node = playUciLine(line, start);
        if (!node) continue;
        getPosition(node).games += games;

        const { moves } = getPosition(node.parent);
        const uci = line.at(-1)!;
        const move = moves.find((played) => played.uci === uci);
        if (move) {
            move.games += games;
            move.points += points;
        } else {
            const san = node.getAlgebraicNotation();
            moves.push({ san, uci, games, points });
        }
    }

    for (const { moves } of positions.values()) {
        moves.sort((a, b) => b.games - a.games);
    }
    return positions;
};
