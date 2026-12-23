"use client";

import { Arrow } from "@/components/board/Arrows";
import StaticBoard from "@/components/board/StaticBoard";
import { PrepMove } from "@/components/repertoire/InPrep";
import ResultsRatio from "@/components/repertoire/movepopularity/ResultsRatio";
import moveStyles from "@/components/repertoire/movepopularity/styles/MoveItem.module.scss";
import ui from "@/components/ui/ui.module.scss";
import { ReactNode, useEffect, useRef, useState } from "react";
import { LuCheck, LuPause, LuPlay } from "react-icons/lu";
import styles from "./Demo.module.scss";
import { AFTER_E5, AFTER_F3, AFTER_NF3, line } from "./line";

const MOVE_DELAY = 260;
const THINKING_TIME = 1600;
const SCROLL_REST = 120;

// Lichess results after 4...e5, taken from the app
const popularMoves = [
    { san: "Nf3", share: "83%", games: "63,871", white: 53, black: 42 },
    { san: "c3", share: "9%", games: "6,579", white: 34, black: 63 },
    { san: "dxe5", share: "3%", games: "2,180", white: 34, black: 60 },
    { san: "d5", share: "2%", games: "1,790", white: 29, black: 68 },
    { san: "Be3", share: "1%", games: "1,147", white: 41, black: 54 },
    { san: "Bc4", share: "1%", games: "907", white: 44, black: 52 },
];

const PopularMoves = () => (
    <>
        <div className={ui["panel-header"]}>
            <h3 className={ui["panel-title"]}>
                Caro-Kann Defense: Maróczy Variation
            </h3>
        </div>
        <ul>
            {popularMoves.map(({ san, share, games, white, black }) => (
                <li key={san} className={moveStyles["popular-move"]}>
                    <PrepMove san={san} inPrep={san === "Nf3"} />
                    <span className={moveStyles.share}>{share}</span>
                    <ResultsRatio
                        white={white}
                        draws={100 - white - black}
                        black={black}
                    />
                    <span className={moveStyles.games}>{games}</span>
                </li>
            ))}
        </ul>
    </>
);

const replies = [
    { san: "3...dxe4", answer: "4.fxe4" },
    { san: "3...e6", answer: null },
    { san: "3...g6", answer: null },
];

const Gaps = () => (
    <>
        <div className={ui["panel-header"]}>
            <h3 className={ui["panel-title"]}>Replies to 3.f3</h3>
        </div>
        <ul>
            {replies.map(({ san, answer }) => (
                <li key={san} className={styles.reply}>
                    <span>{san}</span>
                    {answer ? (
                        <PrepMove san={answer} inPrep />
                    ) : (
                        <span className={styles.gap}>No answer yet</span>
                    )}
                </li>
            ))}
        </ul>
    </>
);

const PuzzleCard = ({ solved }: { solved: boolean }) => (
    <>
        <div className={ui["panel-header"]}>
            <h3 className={ui["panel-title"]}>White to move</h3>
        </div>
        <div className={styles.puzzle}>
            <p className={solved ? styles.solved : undefined}>
                {solved ? (
                    <>
                        <LuCheck aria-hidden="true" /> 5.Nf3. Correct,
                        that&apos;s your line.
                    </>
                ) : (
                    "What did you prepare here?"
                )}
            </p>
        </div>
    </>
);

type Step = {
    title: string;
    text: string;
    /** Moves played on the board when the step is reached */
    position: number;
    arrows: Arrow[];
    label: string;
};

const steps: Step[] = [
    {
        title: "Look up any position",
        text: "See what people at your level play and how it scores, next to Stockfish's best moves.",
        position: AFTER_E5,
        arrows: [{ from: [7, 6], to: [5, 5], tone: "prep" }],
        label: "Board after 4...e5, with an arrow for the prepared move Nf3",
    },
    {
        title: "Find the holes",
        text: "Common replies you have no answer to show up in red, so you know what to learn next.",
        position: AFTER_F3,
        arrows: [
            { from: [3, 3], to: [4, 4], tone: "prep" },
            { from: [1, 4], to: [2, 4], tone: "gap" },
            { from: [1, 6], to: [2, 6], tone: "gap" },
        ],
        label: "Board after 3.f3, with arrows for one prepared reply and two gaps",
    },
    {
        title: "Drill your own lines",
        text: "Puzzles ask for the move you saved. Spaced repetition brings back the ones you missed.",
        position: AFTER_NF3,
        arrows: [],
        label: "Board after 4...e5, where the prepared move Nf3 is played",
    },
];

/**
 * The hero of the landing page: three steps that share one board. They take
 * turns by themselves until someone picks one. On a phone they're a strip to
 * swipe through.
 */
const Demo = ({ children }: { children: ReactNode }) => {
    const [stepIndex, setStepIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(true);
    const stepsRef = useRef<HTMLOListElement>(null);
    const scrollTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
    const [{ played, isForward }, setPlayed] = useState({
        played: 0,
        isForward: true,
    });

    const { position, arrows, label } = steps[stepIndex];
    const hasArrived = played === position;

    // Walks along the line, a move at a time, to the position of the step
    useEffect(() => {
        if (played === position) return;

        const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const isSolving = played === AFTER_E5 && position === AFTER_NF3;
        const next = played + Math.sign(position - played);

        const timeout = setTimeout(
            () =>
                setPlayed({
                    played:
                        isStill && !isSolving
                            ? Math.min(position, AFTER_E5)
                            : next,
                    isForward: position > played,
                }),
            isSolving ? THINKING_TIME : isStill ? 0 : MOVE_DELAY
        );
        return () => clearTimeout(timeout);
    }, [played, position]);

    // Keeps the current step in view on a phone, without moving the page
    useEffect(() => {
        const list = stepsRef.current;
        const step = list?.children[stepIndex];
        if (!list || !step) return;

        const { left } = step.getBoundingClientRect();
        list.scrollBy({ left: left - list.getBoundingClientRect().left });
    }, [stepIndex]);

    useEffect(() => () => clearTimeout(scrollTimeout.current), []);

    const pickStep = (index: number) => {
        setStepIndex(index);
        setIsPlaying(false);
    };

    // Once the strip comes to rest, the step it was swiped to is the current one
    const handleScroll = () => {
        clearTimeout(scrollTimeout.current);
        scrollTimeout.current = setTimeout(() => {
            const list = stepsRef.current;
            if (!list) return;
            const distance = list.scrollWidth - list.clientWidth;
            if (distance <= 0) return;
            const index = Math.round(
                (list.scrollLeft / distance) * (steps.length - 1)
            );
            if (index !== stepIndex) pickStep(index);
        }, SCROLL_REST);
    };

    const { board, move } = line[played];
    const undone = line[played + 1]?.move;
    const slide = isForward
        ? move
        : undone && { from: undone.to, to: undone.from };

    return (
        <div className={styles.hero}>
            <div className={styles.intro}>{children}</div>
            <div className={styles.tour}>
                <ol
                    ref={stepsRef}
                    className={styles.steps}
                    onScroll={handleScroll}
                >
                    {steps.map(({ title, text }, index) => (
                        <li key={title}>
                            <button
                                type="button"
                                className={styles.step}
                                aria-pressed={index === stepIndex}
                                onClick={() => pickStep(index)}
                            >
                                <strong>{title}</strong>
                                <span>{text}</span>
                            </button>
                            {isPlaying && hasArrived && index === stepIndex && (
                                // the bar is also the timer: hovering pauses
                                // both, and with reduced motion neither runs
                                <span
                                    className={styles.timer}
                                    onAnimationEnd={() =>
                                        setStepIndex(
                                            (stepIndex + 1) % steps.length
                                        )
                                    }
                                />
                            )}
                        </li>
                    ))}
                </ol>
                <button
                    type="button"
                    className={styles.play}
                    onClick={() => setIsPlaying(!isPlaying)}
                >
                    {isPlaying ? (
                        <LuPause aria-hidden="true" />
                    ) : (
                        <LuPlay aria-hidden="true" />
                    )}
                    {isPlaying ? "Pause" : "Play"}
                </button>
            </div>
            <div className={styles.example}>
                <StaticBoard
                    board={board}
                    label={label}
                    lastMove={move}
                    slides={slide && [slide]}
                    arrows={hasArrived ? arrows : []}
                />
                <div className={`${ui.panel} ${styles.panel}`}>
                    {stepIndex === 0 && <PopularMoves />}
                    {stepIndex === 1 && <Gaps />}
                    {stepIndex === 2 && (
                        <PuzzleCard solved={played === AFTER_NF3} />
                    )}
                </div>
            </div>
        </div>
    );
};

export default Demo;
