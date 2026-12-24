import { useEffect, useMemo, useRef, useState } from "react";

import { getSlides, Slide } from "@/components/board/slides";
import {
    getBoardAfterMove,
    getLegalMoves,
    isMoveOnPath,
} from "@/components/utils/chessLogic";
import { MovesTreeNode } from "@/components/utils/MovesTree";
import {
    getCurrentPlayerPieces,
    getOppositePlayer,
    includesMove,
} from "@/lib/chess";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { useSavedMoves } from "@/lib/context/saved-moves/SavedMovesContext";
import {
    PendingPromotion,
    PiecePosition,
    Pieces,
    Puzzle,
    PuzzleFeedback,
    SelectedPieceData,
} from "@/lib/types/types";
import { SquareRenderer } from "../SquareRenderer";

const baseSelectedPieceData = { position: null, legalMoves: [] };

export const getSolutionStep = (
    puzzleTree: Puzzle,
    currentNode: MovesTreeNode
) => {
    let index = 0;
    let node = currentNode;
    while (node !== puzzleTree.startingNode) {
        index++;
        node = node.parent;
    }

    return index;
};

const isMoveSame = (
    piece: Pieces,
    from: PiecePosition,
    to: PiecePosition,
    node: MovesTreeNode
): boolean =>
    piece === node.piece &&
    from[0] === node.from[0] &&
    from[1] === node.from[1] &&
    to[0] === node.to[0] &&
    to[1] === node.to[1];

export const useChessboard = (
    mode: "regular" | "puzzle" = "regular",
    feedbackFunction?: (feedback: PuzzleFeedback, nodeId?: string) => void,
    puzzleTree?: Puzzle,
    feedback?: PuzzleFeedback
) => {
    const { currentNode, lastNode, setCurrentNode, setLastNode } =
        usePosition();
    const { color } = useRepertoire();
    const savedMoves = useSavedMoves();

    const board = currentNode.board;
    const currentPlayer = getOppositePlayer(currentNode.player);
    const currentPlayerPieces = getCurrentPlayerPieces(currentPlayer);

    // A puzzle that is solved, that shows an earlier move, or where the
    // opponent's reply is on its way
    const isLocked =
        !!feedback &&
        (feedback === "done" ||
            feedback === "correct" ||
            currentNode !== lastNode ||
            currentPlayer !== puzzleTree?.color);

    const [selectedPieceData, setSelectedPieceData] =
        useState<SelectedPieceData>(baseSelectedPieceData);
    const [pendingPromotion, setPendingPromotion] =
        useState<PendingPromotion | null>(null);

    const [previousNode, setPreviousNode] = useState(currentNode);
    const [slides, setSlides] = useState<Slide[]>([]);
    // A dragged piece is already where it belongs, so it doesn't slide there
    const [wasDropped, setWasDropped] = useState(false);
    if (previousNode !== currentNode) {
        setPreviousNode(currentNode);
        setSlides(wasDropped ? [] : getSlides(previousNode, currentNode));
        setWasDropped(false);
        setSelectedPieceData(baseSelectedPieceData);
        setPendingPromotion(null);
    }

    // The opponent's reply in a puzzle. Dropped when the puzzle changes.
    const replyTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(replyTimeoutRef.current), [puzzleTree]);

    const isCheck = useMemo(() => currentNode.isCheck(), [currentNode]);

    const changeSelectedPiece = (pos: PiecePosition | null) => {
        if (!pos) return setSelectedPieceData(baseSelectedPieceData);
        const legalMoves = getLegalMoves(currentNode, pos);
        setSelectedPieceData({ position: pos, legalMoves });
    };

    const finalizePuzzleMove = (
        piece: Pieces,
        from: PiecePosition,
        to: PiecePosition
    ) => {
        setSelectedPieceData(baseSelectedPieceData);
        const solutionStep = getSolutionStep(puzzleTree!, currentNode);
        const wantedNode =
            currentNode.children[puzzleTree!.solution[solutionStep]];

        const isCorrect = isMoveSame(piece, from, to, wantedNode);
        const isLast = solutionStep === puzzleTree!.solution.length - 1;

        if (isCorrect) {
            setLastNode(wantedNode);
            setCurrentNode(wantedNode);
            if (isLast) {
                feedbackFunction!("correct");
            } else {
                replyTimeoutRef.current = setTimeout(() => {
                    const nextNode =
                        wantedNode.children[
                            puzzleTree!.solution[solutionStep + 1]
                        ];
                    setLastNode(nextNode);
                    setCurrentNode(nextNode);
                    feedbackFunction!("go");
                }, 500);
            }
        } else if (
            currentNode.children.some((child) =>
                isMoveSame(piece, from, to, child)
            )
        ) {
            feedbackFunction!("other");
        } else {
            feedbackFunction!("wrong", currentNode.getMoveHash());
        }
    };

    const finalizeMove = (
        piece: Pieces,
        from: PiecePosition,
        to: PiecePosition,
        newBoard: Pieces[][]
    ) => {
        if (mode === "puzzle") {
            return finalizePuzzleMove(piece, from, to);
        }

        const { node, isNew } = currentNode.addMove(piece, from, to, newBoard);
        setCurrentNode(node);

        let finalNode = node;

        if (!isNew) {
            if (!isMoveOnPath(lastNode, node)) {
                while (finalNode.children.length === 1) {
                    finalNode = finalNode.children[0];
                }
                setLastNode(finalNode);
            }
        } else {
            setLastNode(node);
        }

        changeSelectedPiece(null);

        if (isNew) savedMoves?.save(node);
    };

    const handleMove = (x: number, y: number) => {
        const move = selectedPieceData.legalMoves.find(
            ([pos]) => pos[0] === y && pos[1] === x
        );
        if (!move || !selectedPieceData.position) return;
        const from = selectedPieceData.position;
        const to: [number, number] = [y, x];
        const moveType = move[1];

        if (moveType === "promotion") {
            setPendingPromotion({ from, to });
            return;
        }

        const newBoard = getBoardAfterMove(
            board,
            from,
            to,
            moveType,
            Pieces.EMPTY
        );
        finalizeMove(newBoard[y][x], from, to, newBoard);
    };

    const handlePromotion = (promotedTo: Pieces) => {
        if (!pendingPromotion) return;
        const { from, to } = pendingPromotion;
        const newBoard = getBoardAfterMove(
            board,
            from,
            to,
            "promotion",
            promotedTo
        );
        finalizeMove(promotedTo, from, to, newBoard);
        setPendingPromotion(null);
    };

    const handleSquareClick = (x: number, y: number) => {
        if (isLocked) return;

        const clickedPiece = board[y][x];
        const selected = selectedPieceData.position;
        const isSame = selected?.[0] === y && selected?.[1] === x;

        if (!selected) {
            if (currentPlayerPieces.includes(clickedPiece))
                changeSelectedPiece([y, x]);
            return;
        }

        if (isSame) return changeSelectedPiece(null);
        if (includesMove(selectedPieceData.legalMoves, [y, x]))
            return handleMove(x, y);
        if (currentPlayerPieces.includes(clickedPiece))
            return changeSelectedPiece([y, x]);

        changeSelectedPiece(null);
    };

    const handleDrop = (x: number, y: number) => {
        setWasDropped(includesMove(selectedPieceData.legalMoves, [y, x]));
        handleSquareClick(x, y);
    };

    const renderSquare = (x: number, y: number) =>
        SquareRenderer({
            x,
            y,
            currentNode,
            selectedPieceData,
            pendingPromotion,
            onSquareClick: handleSquareClick,
            onPromotion: handlePromotion,
            isCheck,
            flipped: color === "black",
            slides,
        });

    return {
        board,
        color,
        isLocked,
        changeSelectedPiece,
        handleDrop,
        renderSquare,
    };
};
