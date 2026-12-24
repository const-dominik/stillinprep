import { Puzzle, PuzzleFeedback } from "@/lib/types/types";
import Link from "next/link";
import { Dispatch, SetStateAction } from "react";
import { LuCheck, LuX } from "react-icons/lu";
import SaveError from "../ui/SaveError";
import ui from "../ui/ui.module.scss";
import styles from "./styles/PuzzleInfo.module.scss";

const feedbacksMap: Record<PuzzleFeedback, string> = {
    go: "What did you prepare here?",
    other: "That's in your repertoire too. Find the other move.",
    correct: "Correct, that's your line.",
    wrong: "That's not the move you prepared. Try again.",
    done: "You've solved every puzzle in this set.",
    error: "Couldn't load your puzzles.",
};

const PuzzleInfo = ({
    feedback,
    puzzle,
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
    const getMessage = () => {
        if (!hasLines)
            return "Puzzles are made from your saved lines, and you don't have any yet.";
        if (needsRepertoire) return "Choose which repertoire to practice.";
        if (waiting) return "Preparing puzzles...";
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
                    <button
                        type="button"
                        className={`${ui.button} ${ui.primary}`}
                        disabled={feedback !== "correct"}
                        onClick={nextPuzzle}
                    >
                        Next puzzle
                    </button>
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
