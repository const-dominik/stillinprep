"use client";

import { Arrow } from "@/components/board/Arrows";
import { parseMove } from "@/components/utils/chessAlgebraicNotation";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { PiecePosition } from "@/lib/types/types";
import { fileAndRankToPosition } from "@/lib/utils";
import {
    ComponentProps,
    createContext,
    ReactNode,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

type MoveHint = {
    node: MovesTreeNode;
    from: PiecePosition;
    to: PiecePosition;
};

export type Gap = { node: MovesTreeNode; san: string };

const MoveHintContext = createContext<{
    hint: MoveHint | null;
    setHint: (hint: MoveHint | null) => void;
    gaps: Gap[];
    setGaps: (gaps: Gap[]) => void;
    reply: MoveHint | null;
    setReply: (reply: MoveHint | null) => void;
}>({
    hint: null,
    setHint: () => {},
    gaps: [],
    setGaps: () => {},
    reply: null,
    setReply: () => {},
});

export const MoveHintProvider = ({ children }: { children: ReactNode }) => {
    const [hint, setHint] = useState<MoveHint | null>(null);
    const [gaps, setGaps] = useState<Gap[]>([]);
    const [reply, setReply] = useState<MoveHint | null>(null);
    const value = useMemo(
        () => ({ hint, setHint, gaps, setGaps, reply, setReply }),
        [hint, gaps, reply]
    );

    return (
        <MoveHintContext.Provider value={value}>
            {children}
        </MoveHintContext.Provider>
    );
};

export const isSameMove = (a: Arrow, b: Arrow) =>
    `${a.from}|${a.to}` === `${b.from}|${b.to}`;

/**
 * The arrows for a position: prepared moves, gaps, and the move pointed at.
 * Without `withMoves`, only the last one.
 */
export const useArrows = (node: MovesTreeNode, withMoves = true): Arrow[] => {
    const { hint, gaps, reply } = useContext(MoveHintContext);

    const arrows: Arrow[] = withMoves
        ? node.children.map(({ from, to }) => ({ from, to, tone: "prep" }))
        : [];
    const addNew = (arrow: Arrow) => {
        if (!arrows.some((other) => isSameMove(other, arrow))) {
            arrows.push(arrow);
        }
    };

    for (const gap of withMoves ? gaps : []) {
        if (gap.node !== node) continue;
        const [from, to] = parseMove(gap.san, node);
        addNew({ from, to, tone: "gap" });
    }
    if (withMoves && reply?.node === node) {
        addNew({ from: reply.from, to: reply.to, tone: "gap" });
    }
    if (hint?.node === node) {
        addNew({ from: hint.from, to: hint.to, tone: "hint" });
    }

    return arrows;
};

/**
 * A button that stands for a move in the position of `node`: the board draws
 * the move while the button is pointed at or focused.
 */
export const HintButton = ({
    node,
    san,
    ...props
}: { node: MovesTreeNode; san: string } & Omit<
    ComponentProps<"button">,
    "type" | "onMouseEnter" | "onMouseLeave" | "onFocus" | "onBlur"
>) => {
    const { setHint } = useContext(MoveHintContext);

    const show = () => {
        const [from, to] = parseMove(san, node);
        setHint({ node, from, to });
    };
    const hide = () => setHint(null);

    return (
        <button
            {...props}
            type="button"
            onMouseEnter={show}
            onFocus={show}
            onMouseLeave={hide}
            onBlur={hide}
        />
    );
};

/** Draws replies without an answer when their position is on the board. */
export const useShowGaps = (gaps: Gap[] | undefined) => {
    const { setGaps } = useContext(MoveHintContext);

    useEffect(() => {
        setGaps(gaps ?? []);
        return () => setGaps([]);
    }, [gaps, setGaps]);
};

/** Draws a reply without an answer in the position the page opened with. */
export const useShowReply = (uci: string | undefined) => {
    const { setReply } = useContext(MoveHintContext);
    const { currentNode } = usePosition();
    const [node] = useState(currentNode);

    useEffect(() => {
        if (!uci) return;
        setReply({
            node,
            from: fileAndRankToPosition(uci.slice(0, 2)),
            to: fileAndRankToPosition(uci.slice(2, 4)),
        });
        return () => setReply(null);
    }, [uci, node, setReply]);
};
