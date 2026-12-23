import { MovesTreeNode } from "@/components/utils/MovesTree";
import { mergePathsIntoTree } from "@/components/utils/parseDbResponse";
import { playSanMove } from "@/components/utils/pgn";
import { RepertoireLines } from "@/lib/types/backend-types";
import { Player } from "@/lib/types/types";
import { getPositionKey } from "@/lib/utils";
import { Game } from "./types";

type RepertoireInfo = Pick<RepertoireLines, "id" | "name">;

/** A position of the prep, and where each repertoire has it. */
type PrepPosition = { node: MovesTreeNode; repertoire: RepertoireInfo }[];
type Prep = { positions: Map<string, PrepPosition>; depth: number };

export type GameExit = {
    /**
     * unanswered: the opponent played a move the repertoire has no answer to
     * forgotten: the user played something else than the repertoire says
     * ended: the line in the repertoire stops here
     */
    kind: "unanswered" | "forgotten" | "ended";
    color: Player;
    repertoire: RepertoireInfo;
    /** The last position the repertoire has, as a node of the repertoire */
    node: MovesTreeNode;
    /** What was played there, most common first. Nodes of the games. */
    played: MovesTreeNode[];
    /** What the repertoire says to play there */
    answers: MovesTreeNode[];
    /** Newest first */
    games: Game[];
    lostPoints: number;
};

export type Comparison = {
    exits: GameExit[];
    checkedGames: number;
    /** Games of a color the user has no moves saved for */
    withoutPrep: Record<Player, number>;
    /** Games the user started with a different first move than their prep */
    otherOpenings: Record<Player, number>;
    /** Average number of the user's own moves that were in prep */
    movesInPrep: number;
};

const getKey = (node: MovesTreeNode) => getPositionKey(node.getFEN());

const buildPrep = (repertoires: RepertoireLines[]): Prep => {
    const positions: Prep["positions"] = new Map();
    let depth = 0;

    for (const { id, name, lines } of repertoires) {
        const stack = [mergePathsIntoTree(lines)[0]];
        while (stack.length > 0) {
            const node = stack.pop()!;
            const key = getKey(node);
            const found = positions.get(key) ?? [];
            positions.set(key, [...found, { node, repertoire: { id, name } }]);
            stack.push(...node.children);
        }
        depth = Math.max(depth, ...lines.map((line) => line.length));
    }

    return { positions, depth };
};

/** Replays games in one tree, as most of them share their first moves. */
const createReplay = () => {
    const root = new MovesTreeNode();
    const next = new Map<MovesTreeNode, Map<string, MovesTreeNode | null>>();
    const keys = new Map<MovesTreeNode, string>();

    const play = (node: MovesTreeNode, san: string) => {
        const known = next.get(node) ?? new Map();
        next.set(node, known);
        if (!known.has(san)) known.set(san, playSanMove(node, san));
        return known.get(san) as MovesTreeNode | null;
    };

    return {
        replay: (moves: string[]) => {
            const nodes = [root];
            for (const san of moves) {
                const node = play(nodes.at(-1)!, san);
                if (!node) break;
                nodes.push(node);
            }
            return nodes;
        },
        keyOf: (node: MovesTreeNode) => {
            const key = keys.get(node) ?? getKey(node);
            keys.set(node, key);
            return key;
        },
    };
};

const uniqueMoves = (nodes: MovesTreeNode[]) => {
    const counts = new Map<string, { node: MovesTreeNode; count: number }>();
    for (const node of nodes) {
        const san = node.getAlgebraicNotation();
        const found = counts.get(san) ?? { node, count: 0 };
        counts.set(san, { ...found, count: found.count + 1 });
    }
    return [...counts.values()]
        .toSorted((a, b) => b.count - a.count)
        .map(({ node }) => node);
};

/** Finds where games left the repertoires, and what that cost. */
export const compareGames = (
    games: Game[],
    repertoires: RepertoireLines[]
): Comparison => {
    const prepFor = (color: Player) =>
        buildPrep(
            repertoires.filter(
                (repertoire) =>
                    repertoire.color === color && repertoire.lines.length > 0
            )
        );
    const prep = { white: prepFor("white"), black: prepFor("black") };
    const { replay, keyOf } = createReplay();

    const withoutPrep = { white: 0, black: 0 };
    const otherOpenings = { white: 0, black: 0 };
    const exits = new Map<string, GameExit>();
    let checkedGames = 0;
    let movesInPrep = 0;

    for (const game of games.toSorted((a, b) => b.playedAt - a.playedAt)) {
        const { color } = game;
        const { positions, depth } = prep[color];
        if (positions.size === 0) {
            withoutPrep[color]++;
            continue;
        }

        // One move further than the longest line shows how the game left it
        const nodes = replay(game.moves.slice(0, depth + 1));

        // The last one, because a different order of moves can leave the prep
        // for a while and then come back to it
        const last = nodes.findLastIndex((node) => positions.has(keyOf(node)));
        const isUsersTurn = nodes[last].getCurrentPlayer() === color;
        const ownMoves = Math.floor((last + (color === "white" ? 1 : 0)) / 2);

        const next = nodes.at(last + 1);

        if (isUsersTurn && ownMoves === 0 && next) {
            const found = positions.get(keyOf(nodes[last]))!;
            if (found.some(({ node }) => node.children.length > 0)) {
                otherOpenings[color]++;
                continue;
            }
        }

        checkedGames++;
        movesInPrep += ownMoves;

        // The game ended before it left the prep
        if (!next) continue;

        const found = positions.get(keyOf(nodes[last]))!;
        const answers = found.flatMap(({ node }) => node.children);
        const { node, repertoire } =
            found.find(({ node }) => node.children.length > 0) ?? found[0];

        let kind: GameExit["kind"];
        if (isUsersTurn) kind = answers.length > 0 ? "forgotten" : "unanswered";
        else kind = answers.length > 0 ? "unanswered" : "ended";

        // A reply is its own gap. The others are about the position itself.
        const isNewReply = kind === "unanswered" && !isUsersTurn;
        const key = `${color} ${keyOf(isNewReply ? next : nodes[last])}`;

        const exit = exits.get(key) ?? {
            kind,
            color,
            repertoire,
            node,
            played: [],
            answers: uniqueMoves(answers),
            games: [],
            lostPoints: 0,
        };
        exit.played.push(next);
        exit.games.push(game);
        exit.lostPoints += 1 - game.points;
        exits.set(key, exit);
    }

    return {
        exits: [...exits.values()]
            .map((exit) => ({ ...exit, played: uniqueMoves(exit.played) }))
            .toSorted(
                (a, b) =>
                    b.lostPoints - a.lostPoints ||
                    b.games.length - a.games.length
            ),
        checkedGames,
        withoutPrep,
        otherOpenings,
        movesInPrep: checkedGames > 0 ? movesInPrep / checkedGames : 0,
    };
};
