"use client";

import { MovesTreeNode } from "@/components/utils/MovesTree";
import { getTreeLeavesHashes } from "@/components/utils/walkTree";
import { addMove, manageLeaves } from "@/lib/actions/move";
import { trySave } from "@/lib/trySave";
import { Line } from "@/lib/types/types";
import { createContext, ReactNode, useContext, useMemo, useState } from "react";
import { useRepertoire } from "../repertoire/RepertoireContext";

type SavedMovesContextValue = {
    /** Saves a move that was just added to the tree. */
    save: (node: MovesTreeNode) => Promise<void>;
    /**
     * Deletes a move, with everything after it. Puts it back and returns false
     * when that couldn't be saved.
     */
    remove: (node: MovesTreeNode) => Promise<boolean>;
    /** Why the last change wasn't saved. */
    error: string | null;
    /** Saves the moves that weren't saved, if there are any. */
    retry?: () => Promise<void>;
};

const SavedMovesContext = createContext<SavedMovesContextValue | null>(null);

// Moves on the board that aren't in the database. The tree is kept for the
// browser's back button (see PositionContext), so this has to be kept too.
const unsavedMoves = new WeakMap<Line[], MovesTreeNode[]>();
const getUnsaved = (paths: Line[]) => unsavedMoves.get(paths) ?? [];

const describe = (
    unsaved: MovesTreeNode[],
    advice = "Try again in a minute."
) =>
    unsaved.length === 1
        ? `${unsaved[0].getAlgebraicNotation()} wasn't saved. ${advice}`
        : `${unsaved.length} moves weren't saved. ${advice}`;

const getSavedState = (paths: Line[]) => {
    const unsaved = getUnsaved(paths);
    const error: string | null = unsaved.length > 0 ? describe(unsaved) : null;
    return { paths, unsaved, error };
};

/** Keeps the moves on the board and the ones in the database the same. */
export const SavedMovesProvider = ({ children }: { children: ReactNode }) => {
    const { id, paths, canEdit } = useRepertoire();

    const [state, setState] = useState(() => getSavedState(paths));
    const { unsaved, error } =
        state.paths === paths ? state : getSavedState(paths);

    const value = useMemo(() => {
        const update = (unsaved: MovesTreeNode[], error: string | null) => {
            unsavedMoves.set(paths, unsaved);
            setState({ paths, unsaved, error });
        };

        const save = async (node: MovesTreeNode) => {
            if (!canEdit) return;

            const line = node.getAllMoves();
            const advice = await trySave(() =>
                addMove(
                    id,
                    line.map((move) => move.getUci())
                )
            );

            if (!advice) {
                // The moves before it are saved together with it
                const left = getUnsaved(paths).filter(
                    (move) => !line.includes(move)
                );
                update(left, left.length > 0 ? describe(left) : null);
                return;
            }

            // Deleted while it was being saved
            if (!node.isInTree()) return;
            const others = getUnsaved(paths).filter((move) => move !== node);
            const all = [...others, node];
            update(all, describe(all, advice));
        };

        const remove = async (node: MovesTreeNode) => {
            const isLastChild = node.parent.children.length === 1;
            const leaves = getTreeLeavesHashes(node);
            const isDeleted = (move: MovesTreeNode) =>
                move.getAllMoves().includes(node);

            node.remove();
            if (!canEdit) return true;

            const deletedUnsaved = getUnsaved(paths).filter(isDeleted);
            const left = getUnsaved(paths).filter((move) => !isDeleted(move));
            update(left, left.length > 0 ? describe(left) : null);

            const advice = await trySave(() =>
                manageLeaves(
                    id,
                    leaves,
                    isLastChild ? node.parent.getMoveHash() : undefined
                )
            );
            if (!advice) return true;

            node.restore();
            const all = [...getUnsaved(paths), ...deletedUnsaved];
            const notDeleted = `${node.getAlgebraicNotation()} wasn't deleted. ${advice}`;
            update(
                all,
                all.length > 0 ? `${notDeleted} ${describe(all)}` : notDeleted
            );
            return false;
        };

        return {
            save,
            remove,
            error,
            retry:
                unsaved.length > 0
                    ? async () => {
                          for (const move of unsaved) await save(move);
                      }
                    : undefined,
        };
    }, [id, paths, canEdit, unsaved, error]);

    return <SavedMovesContext value={value}>{children}</SavedMovesContext>;
};

/** Null where moves aren't saved, such as in puzzles. */
export const useSavedMoves = () => useContext(SavedMovesContext);
