"use client";

import { Shape, toggleShape } from "@/components/board/drawings";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { changeDrawing } from "@/lib/actions/drawings";
import { getPositionKey } from "@/lib/chess";
import { DrawingChange, Drawings } from "@/lib/types/types";
import { createContext, ReactNode, useContext, useMemo, useState } from "react";
import { useRepertoire } from "../repertoire/RepertoireContext";

type DrawingsContextValue = {
    getShapes: (node: MovesTreeNode) => Shape[];
    toggle: (node: MovesTreeNode, shape: Shape) => void;
    clear: (node: MovesTreeNode) => void;
    /** Draws with the main button or a finger, instead of moving pieces. */
    isDrawMode: boolean;
    setIsDrawMode: (isDrawMode: boolean) => void;
    /** Why the last change wasn't saved. */
    error: string | null;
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
    const [error, setError] = useState<string | null>(null);

    const [previousSaved, setPreviousSaved] = useState(savedDrawings);
    if (previousSaved !== savedDrawings) {
        setPreviousSaved(savedDrawings);
        setDrawings(getLatest(savedDrawings));
    }

    const value = useMemo(() => {
        const getShapes = (node: MovesTreeNode) =>
            drawings[getPositionKey(node.getFEN())] ?? NO_SHAPES;

        const show = (positionKey: string, shapes: Shape[]) => {
            const changed = {
                ...getLatest(savedDrawings),
                [positionKey]: shapes,
            };
            latestDrawings.set(savedDrawings, changed);
            setDrawings(changed);
        };

        const change = async (node: MovesTreeNode, change: DrawingChange) => {
            const positionKey = getPositionKey(node.getFEN());
            const getCurrent = () =>
                getLatest(savedDrawings)[positionKey] ?? NO_SHAPES;

            const before = getCurrent();
            show(
                positionKey,
                change.type === "clear"
                    ? NO_SHAPES
                    : toggleShape(before, change.shape)
            );
            if (!canEdit) return;

            const response = await changeDrawing(id, positionKey, change).catch(
                () => ({
                    success: false as const,
                    error: "Your last drawing wasn't saved. Check your connection, then try again.",
                })
            );
            setError(response.success ? null : response.error);
            if (response.success) return;

            // Undoes only this change: others can have been made since
            const current = getCurrent();
            show(
                positionKey,
                change.type === "clear"
                    ? [...new Set([...before, ...current])]
                    : toggleShape(current, change.shape)
            );
        };

        return {
            getShapes,
            toggle: (node: MovesTreeNode, shape: Shape) =>
                change(node, {
                    type: getShapes(node).includes(shape) ? "remove" : "add",
                    shape,
                }),
            clear: (node: MovesTreeNode) => change(node, { type: "clear" }),
            isDrawMode,
            setIsDrawMode,
            error,
        };
    }, [id, canEdit, savedDrawings, drawings, isDrawMode, error]);

    return (
        <DrawingsContext.Provider value={value}>
            {children}
        </DrawingsContext.Provider>
    );
};

/** Null where drawing isn't possible, such as in puzzles. */
export const useDrawings = () => useContext(DrawingsContext);
