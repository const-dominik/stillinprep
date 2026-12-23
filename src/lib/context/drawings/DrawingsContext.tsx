"use client";

import { Shape, toggleShape } from "@/components/board/drawings";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { saveDrawing } from "@/lib/actions/drawings";
import { Drawings } from "@/lib/types/types";
import { getPositionKey } from "@/lib/utils";
import { createContext, ReactNode, useContext, useMemo, useState } from "react";
import { useRepertoire } from "../repertoire/RepertoireContext";

type DrawingsContextValue = {
    getShapes: (node: MovesTreeNode) => Shape[];
    toggle: (node: MovesTreeNode, shape: Shape) => void;
    clear: (node: MovesTreeNode) => void;
    /** Draws with the main button or a finger, instead of moving pieces. */
    isDrawMode: boolean;
    setIsDrawMode: (isDrawMode: boolean) => void;
    hasFailed: boolean;
};

const DrawingsContext = createContext<DrawingsContextValue | null>(null);

const NO_SHAPES: Shape[] = [];

// The browser's back button shows a page again with the data it was loaded
// with. This keeps what was drawn since then, for as long as that data lives.
const latestDrawings = new WeakMap<Drawings, Drawings>();
const getLatest = (saved: Drawings) => latestDrawings.get(saved) ?? saved;

/** What the user drew on the positions of a repertoire. */
export const DrawingsProvider = ({ children }: { children: ReactNode }) => {
    const { id, canEdit, drawings: savedDrawings } = useRepertoire();

    const [drawings, setDrawings] = useState(() => getLatest(savedDrawings));
    const [isDrawMode, setIsDrawMode] = useState(false);
    const [hasFailed, setHasFailed] = useState(false);

    const [previousSaved, setPreviousSaved] = useState(savedDrawings);
    if (previousSaved !== savedDrawings) {
        setPreviousSaved(savedDrawings);
        setDrawings(getLatest(savedDrawings));
    }

    const value = useMemo(() => {
        const getShapes = (node: MovesTreeNode) =>
            drawings[getPositionKey(node.getFEN())] ?? NO_SHAPES;

        const change = async (node: MovesTreeNode, shapes: Shape[]) => {
            const positionKey = getPositionKey(node.getFEN());
            const changed = { ...drawings, [positionKey]: shapes };
            latestDrawings.set(savedDrawings, changed);
            setDrawings(changed);
            if (!canEdit) return;

            // Next.js runs actions one at a time, so the last change wins
            const response = await saveDrawing(id, positionKey, shapes).catch(
                () => ({ success: false })
            );
            setHasFailed(!response.success);
        };

        return {
            getShapes,
            toggle: (node: MovesTreeNode, shape: Shape) =>
                change(node, toggleShape(getShapes(node), shape)),
            clear: (node: MovesTreeNode) => change(node, []),
            isDrawMode,
            setIsDrawMode,
            hasFailed,
        };
    }, [id, canEdit, savedDrawings, drawings, isDrawMode, hasFailed]);

    return (
        <DrawingsContext.Provider value={value}>
            {children}
        </DrawingsContext.Provider>
    );
};

/** Null where drawing isn't possible, such as in puzzles. */
export const useDrawings = () => useContext(DrawingsContext);
