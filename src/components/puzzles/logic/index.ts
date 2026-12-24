import { MovesTreeNode } from "@/components/utils/MovesTree";
import { mergePathsIntoTree } from "@/components/utils/parseDbResponse";
import { saveSpacedRepetitionData } from "@/lib/actions/puzzles";
import { getRepertoire } from "@/lib/actions/repertoire";
import { trySave } from "@/lib/trySave";
import { DbGlobalRepertoire } from "@/lib/types/backend-types";
import {
    Line,
    MyOption,
    Pieces,
    Puzzle,
    PuzzleFeedback,
    PuzzleMode,
    SpacedPuzzleData,
} from "@/lib/types/types";
import { getOppositePlayer, getTreeLeaves, shuffle } from "@/lib/utils";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const getMovesUp = () => (Math.floor(Math.random() * 3) + 1) * 2 - 1;

export const createPuzzlesFromTree = (
    paths: Line[],
    color: "white" | "black"
): Puzzle[] => {
    if (!paths.length) return [];
    const [root] = mergePathsIntoTree(paths);
    const puzzles = [];

    let leaves = getTreeLeaves(root).map((leaf) =>
        leaf.player === color ? leaf : leaf.parent
    );

    while (leaves.length > 0) {
        const newLeaves = [];

        for (const leaf of leaves) {
            if (!leaf || leaf.isClaimed()) continue;
            if (leaf === leaf.parent) continue;

            const movesUp = getMovesUp();
            const startingNode = goUpMoves(leaf, movesUp);

            if (startingNode) {
                const puzzle = createPuzzleFromLeaf(leaf, startingNode);
                puzzles.push({ ...puzzle, color, root });

                let current = leaf;
                while (current !== startingNode.parent) {
                    current.claim();
                    current = current.parent;
                }

                if (startingNode.parent) {
                    newLeaves.push(startingNode.parent);
                }
            }
        }

        leaves = newLeaves;
    }

    return puzzles;
};

const createPuzzleFromLeaf = (
    targetNode: MovesTreeNode,
    startingNode: MovesTreeNode
) => {
    const solution = [];
    let currentNode = targetNode;

    while (currentNode !== startingNode) {
        const childIndex = currentNode.parent.children.indexOf(currentNode);
        solution.push(childIndex);
        currentNode = currentNode.parent;
    }

    let newLeaf = null;
    if (targetNode.children.length === 1) {
        newLeaf = targetNode;
    } else if (targetNode.children.length > 1) {
        const allSiblingSubtreesClaimed = targetNode.parent.children
            .filter((child) => child !== targetNode)
            .every((sibling) => isSubtreeClaimed(sibling));

        if (allSiblingSubtreesClaimed) {
            newLeaf = targetNode.parent;
        }
    }

    return {
        startingNode,
        targetNode,
        solution: solution.reverse(),
        newLeaf,
    };
};

const isSubtreeClaimed = (node: MovesTreeNode): boolean => {
    if (node.isClaimed()) return true;

    if (node.children.length === 0) return false;

    return node.children.every((child) => isSubtreeClaimed(child));
};

const goUpMoves = (node: MovesTreeNode, moves: number) => {
    let current = node;

    for (let i = 0; i < moves; i++) {
        if (i % 2 === 1) {
            if (
                current.parent === current.parent.parent ||
                current.parent.parent === current.parent.parent.parent
            )
                return current;

            if (current.parent.parent.isClaimed()) return current;
        }

        current = current.parent;
    }

    if (current.piece === Pieces.EMPTY) return null;

    return current;
};

export const createRepertoire = (color: "white" | "black") => ({
    color: color,
    paths: [],
    timeControls: null,
    ratings: null,
    depth: null,
});

const walkPuzzleNodes = (
    puzzle: Puzzle,
    callback: (node: MovesTreeNode) => void
) => {
    let node = puzzle.targetNode;
    while (node && node !== puzzle.startingNode.parent) {
        callback(node);
        node = node.parent;
    }
};

const getPuzzleMoveIdsByColor = (puzzle: Puzzle) => {
    const ids: string[] = [];
    walkPuzzleNodes(puzzle, (node) => {
        if (getOppositePlayer(node.player) === puzzle.color) {
            ids.push(node.getMoveHash());
        }
    });
    return ids;
};

type Mistakes = Record<string, number>;

// Enough to practice the position again tomorrow: the move wasn't remembered
const MISTAKES_WHEN_SHOWN = 3;

const addMistakes = (a: Mistakes, b: Mistakes) => {
    const sum = { ...a };
    for (const [id, count] of Object.entries(b)) {
        sum[id] = (sum[id] ?? 0) + count;
    }
    return sum;
};

/** Saves how puzzles went. What wasn't saved is sent again with the next one. */
const useSaveResults = () => {
    const unsavedRef = useRef<Mistakes>({});
    const [error, setError] = useState<string | null>(null);

    const save = useCallback(async (mistakes: Mistakes = {}) => {
        // Every save counts as another review, so nothing is sent twice
        const results = addMistakes(unsavedRef.current, mistakes);
        unsavedRef.current = {};
        if (Object.keys(results).length === 0) return;

        const advice = await trySave(() => saveSpacedRepetitionData(results));
        if (advice) {
            unsavedRef.current = addMistakes(unsavedRef.current, results);
        }
        setError(advice && `Your puzzle progress wasn't saved. ${advice}`);
    }, []);

    return { save, error };
};

class SpacedRepetitionManager {
    private spacedPuzzles: Puzzle[] = [];
    private currentPosition = 0;
    private wrongNodes: Mistakes = {};

    constructor(
        private spacedData: SpacedPuzzleData,
        private globalPuzzles: Puzzle[]
    ) {
        this.initialize();
    }

    private initialize() {
        const now = Date.now();
        const idsToRepeat = new Set(
            Object.entries(this.spacedData.puzzles)
                .filter(
                    ([, puzzleData]) =>
                        now >= new Date(puzzleData.next_attempt).getTime()
                )
                .map(([id]) => id)
        );
        const knownIds = new Set(Object.keys(this.spacedData.puzzles));

        this.spacedPuzzles = shuffle(
            this.globalPuzzles.filter((puzzle) => {
                let shouldUse = false;
                walkPuzzleNodes(puzzle, (node) => {
                    if (getOppositePlayer(node.player) !== puzzle.color) return;
                    const id = node.getMoveHash();
                    if (idsToRepeat.has(id) || !knownIds.has(id)) {
                        shouldUse = true;
                    }
                });
                return shouldUse;
            })
        );
    }

    getCurrentPuzzle(): Puzzle | null {
        return this.spacedPuzzles[this.currentPosition] || null;
    }

    getRemainingCount(): number {
        return Math.max(0, this.spacedPuzzles.length - this.currentPosition);
    }

    isComplete(): boolean {
        return this.currentPosition >= this.spacedPuzzles.length;
    }

    markWrongNode(nodeId: string, mistakes = 1) {
        this.wrongNodes[nodeId] = (this.wrongNodes[nodeId] || 0) + mistakes;
    }

    /** Moves on, and returns the number of mistakes made in each position. */
    completeCurrentPuzzle(): Mistakes {
        const currentPuzzle = this.getCurrentPuzzle();
        if (!currentPuzzle) return {};

        getPuzzleMoveIdsByColor(currentPuzzle).forEach((id) => {
            this.wrongNodes[id] ??= 0;
        });
        const mistakes = this.wrongNodes;
        this.wrongNodes = {};

        this.currentPosition++;
        return mistakes;
    }

    reset() {
        this.currentPosition = 0;
        this.wrongNodes = {};
    }
}

export const usePuzzleManager = (
    paths: DbGlobalRepertoire,
    spacedData: SpacedPuzzleData
) => {
    const [mode, setMode] = useState<PuzzleMode>("global");
    const [repertoire, setRepertoire] = useState<MyOption | null>(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [feedback, setFeedback] = useState<PuzzleFeedback>("go");
    const [shownMove, setShownMove] = useState<MovesTreeNode | null>(null);
    const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
    const [loading, setLoading] = useState(false);
    const [autoSkip, setAutoSkip] = useState(false);
    const [spacedPosition, setSpacedPosition] = useState(0);
    const [hasLoaded, setHasLoaded] = useState(false);
    const [attempt, setAttempt] = useState(0);

    const globalPuzzles = useMemo(() => {
        const { white, black } = paths;
        const whitePuzzles = createPuzzlesFromTree(white, "white");
        const blackPuzzles = createPuzzlesFromTree(black, "black");
        return [...whitePuzzles, ...blackPuzzles];
    }, [paths]);

    const [spacedManager] = useState(
        () => new SpacedRepetitionManager(spacedData, globalPuzzles)
    );

    const { save: saveResults, error: saveError } = useSaveResults();

    const currentPuzzle = useMemo(() => {
        if (mode === "spaced") {
            return spacedManager.getCurrentPuzzle();
        }
        return puzzles[currentIndex] || null;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode, puzzles, currentIndex, spacedPosition, spacedManager]);

    const handleFeedback = useCallback(
        (status: PuzzleFeedback, nodeId?: string) => {
            setFeedback(status);
            if (status === "go" || status === "correct") setShownMove(null);

            if (status === "wrong" && nodeId && mode === "spaced") {
                spacedManager.markWrongNode(nodeId);
            }
        },
        [mode, spacedManager]
    );

    const showMove = useCallback(
        (move: MovesTreeNode) => {
            setFeedback("shown");
            setShownMove(move);

            if (mode === "spaced") {
                spacedManager.markWrongNode(
                    move.parent.getMoveHash(),
                    MISTAKES_WHEN_SHOWN
                );
            }
        },
        [mode, spacedManager]
    );

    const nextPuzzle = useCallback(() => {
        if (mode === "spaced") {
            if (feedback === "correct") {
                saveResults(spacedManager.completeCurrentPuzzle());
            }

            if (spacedManager.isComplete()) {
                setFeedback("done");
            } else {
                setFeedback("go");
                setSpacedPosition((prev) => prev + 1);
            }
        } else {
            const nextIndex = currentIndex + 1;
            if (nextIndex < puzzles.length) {
                setCurrentIndex(nextIndex);
                setFeedback("go");
            } else {
                setFeedback("done");
            }
        }
    }, [
        mode,
        feedback,
        currentIndex,
        puzzles.length,
        spacedManager,
        saveResults,
    ]);

    useEffect(() => {
        if (feedback === "correct" && autoSkip) {
            const timer = setTimeout(nextPuzzle, 100);
            return () => clearTimeout(timer);
        }
    }, [feedback, autoSkip, nextPuzzle]);

    useEffect(() => {
        let isCancelled = false;

        const loadPuzzlesForMode = async () => {
            setLoading(true);
            setHasLoaded(true);
            setFeedback("go");
            setShownMove(null);
            setCurrentIndex(0);

            try {
                switch (mode) {
                    case "global":
                        setPuzzles(shuffle(globalPuzzles));
                        setFeedback(globalPuzzles.length ? "go" : "done");
                        break;

                    case "repertoire":
                        if (repertoire) {
                            const data = await getRepertoire(repertoire.value);
                            if (isCancelled) return;
                            if (data.success && data.value) {
                                const repPuzzles = createPuzzlesFromTree(
                                    data.value.paths,
                                    data.value.color
                                );
                                setPuzzles(shuffle(repPuzzles));
                                setFeedback(repPuzzles.length ? "go" : "done");
                            } else {
                                setPuzzles([]);
                                setFeedback("error");
                            }
                        } else {
                            setPuzzles([]);
                            setFeedback("done");
                        }
                        break;

                    case "spaced":
                        setPuzzles([]);
                        setSpacedPosition(0);
                        setFeedback(
                            spacedManager.getRemainingCount() > 0
                                ? "go"
                                : "done"
                        );
                        break;
                }
            } catch (error) {
                console.error("Error loading puzzles:", error);
                if (isCancelled) return;
                setPuzzles([]);
                setFeedback("error");
            } finally {
                if (!isCancelled) setLoading(false);
            }
        };

        loadPuzzlesForMode();

        return () => {
            isCancelled = true;
        };
    }, [mode, repertoire, globalPuzzles, spacedManager, attempt]);

    const retry = useCallback(() => setAttempt((prev) => prev + 1), []);

    const puzzlesNotLoaded = useMemo(() => {
        if (loading) return true;
        if (feedback === "done" || feedback === "error") return false;

        if (mode === "spaced") {
            return spacedManager.getRemainingCount() === 0;
        }

        return !currentPuzzle;
    }, [loading, feedback, mode, currentPuzzle, spacedManager]);

    return {
        mode,
        setMode,
        repertoire,
        setRepertoire,
        currentPuzzle,
        feedback,
        handleFeedback,
        shownMove,
        showMove,
        nextPuzzle,
        autoSkip,
        setAutoSkip,
        loading,
        puzzlesNotLoaded,
        retry,
        saveError,
        saveAgain: () => saveResults(),
        spacedPuzzlesRemaining:
            // Puzzles are random, so the server would render another number
            hasLoaded ? spacedManager.getRemainingCount() : 0,
    };
};
