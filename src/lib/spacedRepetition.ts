import { SpacedPuzzle } from "./types/types";

const MIN_EASE = 1.3;

const grade = (mistakes: number) => (mistakes <= 3 ? 5 - mistakes : 1);

/** Schedules the next review of a position, using the SM-2 algorithm. */
export const reviewPuzzle = (
    previous: SpacedPuzzle | undefined,
    mistakes: number,
    now: Date
): SpacedPuzzle => {
    let {
        repetition,
        interval,
        ease_factor: ease,
    } = previous ?? { repetition: 0, interval: 0, ease_factor: 2.5 };

    const g = grade(mistakes);

    if (g >= 3) {
        if (repetition === 0) interval = 1;
        else if (repetition === 1) interval = 6;
        else interval = Math.round(interval * ease);

        ease += 0.1 - (5 - g) * (0.08 + (5 - g) * 0.02);
        repetition++;
    } else {
        repetition = 0;
        interval = 1;
        ease -= 0.2;
    }

    const nextAttempt = new Date(now);
    nextAttempt.setDate(nextAttempt.getDate() + interval);

    return {
        next_attempt: nextAttempt.toISOString(),
        ease_factor: Math.max(MIN_EASE, Number(ease.toFixed(6))),
        interval,
        repetition,
    };
};
