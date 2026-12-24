import { createPuzzlesFromTree } from "@/components/puzzles/logic";
import { mergePathsIntoTree } from "@/components/utils/parseDbResponse";
import { moveToMoveHistory } from "@/components/utils/walkTree";
import { Puzzle } from "@/lib/types/types";
import { toLine } from "../../utils";

jest.mock("@/lib/actions/puzzles", () => ({}));
jest.mock("@/lib/actions/repertoire", () => ({}));

const paths = [
    // the Ruy Lopez, with two replies, two of your own moves, and a line that
    // ends with the opponent's move
    "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1",
    "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5c6 d7c6",
    "e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1",
    "e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4",
    "e2e4 e7e5 f1c4",
    "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4",
    "e2e4 c7c5 g1f3 b8c6",
    "e2e4 e7e6",
    "d2d4 d7d5 c2c4 e7e6 b1c3",
].map(toLine);

/** A repeatable stand-in for Math.random. */
const seededRandom = (seed: number) => () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
};
const seeds = Array.from({ length: 100 }, (_, i) => i + 1);

const getNodes = (puzzle: Puzzle) => {
    const nodes = [puzzle.startingNode];
    for (const child of puzzle.solution) {
        nodes.push(nodes.at(-1)!.children[child]);
    }
    return nodes;
};

const getAskedMoves = (puzzles: Puzzle[], color: "white" | "black") =>
    puzzles
        .flatMap((puzzle) => getNodes(puzzle).slice(1))
        .filter((node) => node.player === color)
        .map((node) => moveToMoveHistory(node))
        .toSorted();

/** Every move of this color, except White's first ones. */
const getMovesToAsk = (color: "white" | "black") => {
    const moves: string[] = [];
    const level = [mergePathsIntoTree(paths)[0]];
    for (const node of level) {
        level.push(...node.children);
        if (node.player === color && node.parent.parent !== node.parent) {
            moves.push(moveToMoveHistory(node));
        }
    }
    return moves.toSorted();
};

afterEach(() => jest.restoreAllMocks());

describe.each(["white", "black"] as const)("puzzles for %s", (color) => {
    const createWithSeed = (seed: number) => {
        jest.spyOn(Math, "random").mockImplementation(seededRandom(seed));
        return createPuzzlesFromTree(paths, color);
    };

    it("ask for every prepared move once, but not for White's first", () => {
        const movesToAsk = getMovesToAsk(color);
        expect(movesToAsk.length).toBeGreaterThan(5);

        for (const seed of seeds) {
            expect(getAskedMoves(createWithSeed(seed), color)).toEqual(
                movesToAsk
            );
        }
    });

    it("start after the opponent's move and end with one to three of yours", () => {
        const lengths = new Set<number>();

        for (const puzzle of seeds.flatMap(createWithSeed)) {
            const nodes = getNodes(puzzle);
            expect(nodes[0].player).not.toBe(color);
            expect(nodes.at(-1)).toBe(puzzle.targetNode);
            expect(puzzle.targetNode.player).toBe(color);
            expect(puzzle.color).toBe(color);
            lengths.add(puzzle.solution.length);
        }

        expect([...lengths].toSorted()).toEqual([1, 3, 5]);
    });
});

it("makes no puzzles when there is nothing to ask", () => {
    expect(createPuzzlesFromTree([], "white")).toEqual([]);
    expect(createPuzzlesFromTree([toLine("e2e4 e7e5")], "white")).toEqual([]);
    expect(createPuzzlesFromTree([toLine("e2e4")], "black")).toEqual([]);
});
