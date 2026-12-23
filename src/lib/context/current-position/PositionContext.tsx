"use client";

import { MovesTreeNode } from "@/components/utils/MovesTree";
import { mergePathsIntoTree } from "@/components/utils/parseDbResponse";
import { Line, PositionContextValue, Puzzle } from "@/lib/types/types";
import { createContext, ReactNode, useContext, useMemo, useState } from "react";
import { useRepertoire } from "../repertoire/RepertoireContext";

const PositionContext = createContext<PositionContextValue | null>(null);

// The browser's back button shows a page again with the data it was loaded
// with. Moves are played and deleted in the tree itself, so keeping the tree
// for as long as that data lives brings those changes back too.
const trees = new WeakMap<Line[], MovesTreeNode>();

const getLongestLine = (root: MovesTreeNode) => {
    let level = [root];
    let last = root;
    while (level.length > 0) {
        last = level[0];
        level = level.flatMap((node) => node.children);
    }
    return last;
};

const getTree = (paths: Line[]) => {
    const root = trees.get(paths) ?? mergePathsIntoTree(paths)[0];
    trees.set(paths, root);
    return [root, getLongestLine(root)];
};

export const PositionProvider = ({
    children,
    puzzle,
}: {
    children: ReactNode;
    puzzle?: Puzzle;
}) => {
    const { paths } = useRepertoire();

    // Moves are added to this tree in place, so it has to stay the same object
    // for as long as the repertoire or the puzzle does
    const [root, startingNode] = useMemo(
        () => (puzzle ? [puzzle.root, puzzle.startingNode] : getTree(paths)),
        [paths, puzzle]
    );

    const [currentNode, setCurrentNode] = useState(startingNode);
    const [lastNode, setLastNode] = useState(startingNode);
    const [analysisNode, setAnalysisNode] = useState(root);

    const [previousStart, setPreviousStart] = useState(startingNode);
    if (previousStart !== startingNode) {
        setPreviousStart(startingNode);
        setCurrentNode(startingNode);
        setLastNode(startingNode);
        setAnalysisNode(root);
    }

    const value = useMemo(
        () => ({
            currentNode,
            setCurrentNode,
            lastNode,
            setLastNode,
            analysisNode,
            setAnalysisNode,
            root,
        }),
        [currentNode, lastNode, analysisNode, root]
    );

    return (
        <PositionContext.Provider value={value}>
            {children}
        </PositionContext.Provider>
    );
};

export const usePosition = () => {
    const context = useContext(PositionContext);
    if (!context) {
        throw new Error("Context is null!");
    }

    return context;
};
