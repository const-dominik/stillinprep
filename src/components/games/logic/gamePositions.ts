import { MovesTreeNode } from "@/components/utils/MovesTree";
import { playUciMove } from "@/components/utils/uci";
import { Player } from "@/lib/types/types";
import { getPositionKey } from "@/lib/utils";
import { createReplay } from "./replay";
import { Game } from "./types";

// The opening. Later positions hardly ever come up twice.
const MAX_PLIES = 30;

// Once or twice could be an experiment or a slip
const MIN_GAMES = 3;

export type PlayedMove = {
    /** The position after the move, in a tree of all the games */
    node: MovesTreeNode;
    uci: string;
    games: number;
    /** Points of the user in those games */
    points: number;
};

/** A position that games went through. The most played move comes first. */
export type GamePosition = { games: number; moves: PlayedMove[] };

export type GamePositions = {
    root: MovesTreeNode;
    /** Number of games with this color */
    games: number;
    get: (node: MovesTreeNode) => GamePosition | undefined;
};

const collectPositions = (games: Game[], color: Player): GamePositions => {
    const { root, replay, keyOf } = createReplay();
    const positions = new Map<string, Map<string, PlayedMove>>();
    const own = games
        .filter((game) => game.color === color)
        .toSorted((a, b) => b.playedAt - a.playedAt);

    for (const { moves, points } of own) {
        const nodes = replay(moves.slice(0, MAX_PLIES));
        const seen = new Set<string>();

        for (const [index, node] of nodes.slice(1).entries()) {
            const key = keyOf(nodes[index]);
            // Repeated moves don't make a game count twice
            if (seen.has(key)) continue;
            seen.add(key);

            const played = positions.get(key) ?? new Map<string, PlayedMove>();
            positions.set(key, played);

            const uci = node.getUci();
            const move = played.get(uci) ?? { node, uci, games: 0, points: 0 };
            played.set(uci, {
                ...move,
                games: move.games + 1,
                points: move.points + points,
            });
        }
    }

    const sorted = new Map(
        [...positions].map(([key, played]) => {
            const moves = [...played.values()].toSorted(
                (a, b) => b.games - a.games
            );
            const total = moves.reduce((sum, { games }) => sum + games, 0);
            return [key, { games: total, moves }];
        })
    );

    return {
        root,
        games: own.length,
        get: (node) => sorted.get(getPositionKey(node.getFEN())),
    };
};

const collected = new WeakMap<Game[], Partial<Record<Player, GamePositions>>>();

/** What was played in each opening position, in games with one color. */
export const getGamePositions = (games: Game[], color: Player) => {
    const known = collected.get(games) ?? {};
    known[color] ??= collectPositions(games, color);
    collected.set(games, known);
    return known[color];
};

/** The user's most played move, or null when it's too rare to be a habit. */
export const getUsualMove = (position: GamePosition | undefined) => {
    const [move] = position?.moves ?? [];
    return move && move.games >= MIN_GAMES ? move : null;
};

export type UsualLine = { id: string; node: MovesTreeNode; games: number };

/**
 * Lines made of the moves the user usually plays, and of the replies they met
 * more than once or twice. Every line ends with a move of the user, as a reply
 * without an answer would be a gap.
 */
export const getUsualLines = (
    positions: GamePositions,
    color: Player
): UsualLine[] => {
    const lines: UsualLine[] = [];
    const answered = new Set<string>();

    /** Returns false when the user has no usual answer here. */
    const addAnswer = (node: MovesTreeNode): boolean => {
        const move = getUsualMove(positions.get(node));
        if (!move) return false;

        // Reached before with a different order of moves, and answered there
        const key = getPositionKey(node.getFEN());
        if (answered.has(key)) return false;
        answered.add(key);

        // Played from this node, as games can get here in different ways
        const next = playUciMove(node, move.uci)!.node;
        if (!addReplies(next)) {
            lines.push({ id: move.uci + key, node: next, games: move.games });
        }
        return true;
    };

    const addReplies = (node: MovesTreeNode): boolean => {
        const replies = (positions.get(node)?.moves ?? []).filter(
            ({ games }) => games >= MIN_GAMES
        );
        return replies
            .map(({ uci }) => addAnswer(playUciMove(node, uci)!.node))
            .some(Boolean);
    };

    if (color === "white") addAnswer(positions.root);
    else addReplies(positions.root);

    return lines.toSorted((a, b) => b.games - a.games);
};
