import { getOppositePlayer } from "@/lib/chess";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { Puzzle, PuzzleFeedback } from "@/lib/types/types";
import Link from "next/link";
import { Dispatch, SetStateAction } from "react";
import { LuCheck, LuX } from "react-icons/lu";
import { getSolutionStep } from "../repertoire/chessboard/logic/useChessboard";
import SaveError from "../ui/SaveError";
import ui from "../ui/ui.module.scss";
import { MovesTreeNode } from "../utils/MovesTree";
import styles from "./styles/PuzzleInfo.module.scss";

const feedbacksMap: Record<PuzzleFeedback, string> = {
    go: "What did you prepare here?",
    other: "That's in your repertoire too. Find the other move.",
    correct: "Correct, that's your line.",
    shown: "Play the move with the arrow.",
    wrong: "That's not the move you prepared. Try again.",
    done: "You've solved every puzzle in this set.",
    error: "Couldn't load your puzzles.",
};

const PuzzleInfo = ({
    feedback,
    puzzle,
    shownMove,
    showMove,
    autoSkip,
    setAutoSkip,
    streak,
    nextPuzzle,
    retry,
    saveError,
    saveAgain,
    waiting,
    needsRepertoire,
    hasLines,
}: {
    feedback: PuzzleFeedback;
    puzzle: Puzzle | null;
    shownMove: MovesTreeNode | null;
    showMove: (move: MovesTreeNode) => void;
    autoSkip: boolean;
    setAutoSkip: Dispatch<SetStateAction<boolean>>;
    streak: number;
    nextPuzzle: () => void;
    retry: () => void;
    saveError: string | null;
    saveAgain: () => void;
    waiting: boolean;
    needsRepertoire: boolean;
    hasLines: boolean;
}) => {
    const { lastNode, setCurrentNode } = usePosition();

    const getMessage = () => {
        if (!hasLines)
            return "Puzzles are made from your saved lines, and you don't have any yet.";
        if (needsRepertoire) return "Choose which repertoire to practice.";
        if (waiting) return "Preparing puzzles...";
        if (feedback === "shown" && shownMove)
            return `You prepared ${shownMove.getAlgebraicNotation()}. Play it to go on.`;
        return feedbacksMap[feedback];
    };
    const failed =
        hasLines && !needsRepertoire && !waiting && feedback === "error";
    const isPlaying =
        hasLines &&
        !needsRepertoire &&
        !waiting &&
        feedback !== "done" &&
        feedback !== "error" &&
        puzzle;
    // not once it's solved, or while the opponent's reply is on its way
    const canShowMove =
        isPlaying &&
        !shownMove &&
        feedback !== "correct" &&
        getOppositePlayer(lastNode.player) === puzzle.color;

    const handleShowMove = () => {
        if (!puzzle) return;
        const step = getSolutionStep(puzzle, lastNode);
        // back from an earlier move, to the position the answer belongs to
        setCurrentNode(lastNode);
        showMove(lastNode.children[puzzle.solution[step]]);
    };

    return (
        <section className={`${ui.panel} ${styles.container}`}>
            {isPlaying && (
                <div className={ui["panel-header"]}>
                    <h2 className={ui["panel-title"]}>
                        <img
                            src={`/pieces/${puzzle.color === "white" ? "w" : "b"}P.svg`}
                            alt=""
                            className={styles.side}
                        />
                        {puzzle.color === "white" ? "White" : "Black"} to move
                    </h2>
                </div>
            )}
            <div className={styles.body}>
                {hasLines && streak > 1 && (
                    <p className={styles.streak}>
                        {/* a new key replays the animation when the number grows */}
                        <strong key={streak}>{streak}</strong> in a row
                    </p>
                )}
                <p
                    className={`${styles.feedback} ${isPlaying ? (styles[feedback] ?? "") : ""}`}
                    role="status"
                >
                    {isPlaying && feedback === "correct" && (
                        <LuCheck aria-hidden="true" />
                    )}
                    {isPlaying && feedback === "wrong" && (
                        <LuX aria-hidden="true" />
                    )}
                    {getMessage()}
                </p>
                {!hasLines && (
                    <Link
                        href="/repertoire"
                        className={`${ui.button} ${ui.primary}`}
                    >
                        Go to your repertoires
                    </Link>
                )}
                {failed && (
                    <button
                        type="button"
                        className={`${ui.button} ${ui.primary}`}
                        onClick={retry}
                    >
                        Try again
                    </button>
                )}
                {isPlaying && (
                    <div className={styles.actions}>
                        <button
                            type="button"
                            className={ui.button}
                            disabled={!canShowMove}
                            onClick={handleShowMove}
                        >
                            Show the move
                        </button>
                        <button
                            type="button"
                            className={`${ui.button} ${ui.primary}`}
                            disabled={feedback !== "correct"}
                            onClick={nextPuzzle}
                        >
                            Next puzzle
                        </button>
                    </div>
                )}
                {hasLines && (
                    <label className={styles["auto-puzzle"]}>
                        <input
                            type="checkbox"
                            checked={autoSkip}
                            onChange={() => setAutoSkip((skip) => !skip)}
                        />
                        Go to the next puzzle automatically
                    </label>
                )}
            </div>
            <SaveError message={saveError} onRetry={saveAgain} />
        </section>
    );
};

export default PuzzleInfo;
