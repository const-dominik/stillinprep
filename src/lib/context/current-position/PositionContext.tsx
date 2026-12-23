"use client";

import { mergePathsIntoTree } from "@/components/utils/parseDbResponse";
import { PositionContextValue, Puzzle } from "@/lib/types/types";
import { createContext, ReactNode, useContext, useMemo, useState } from "react";
import { useRepertoire } from "../repertoire/RepertoireContext";

const PositionContext = createContext<PositionContextValue | null>(null);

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
        () =>
            puzzle
                ? [puzzle.root, puzzle.startingNode]
                : mergePathsIntoTree(paths),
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
