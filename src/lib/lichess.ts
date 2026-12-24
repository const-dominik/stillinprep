import type { LiDbAvgRating, LiDbRating, TimeControl } from "./types/types";

export const liRatingsAvgs: LiDbAvgRating[] = [
    500, 1100, 1300, 1500, 1700, 1900, 2100, 2300,
] as const;

export const liRatings: LiDbRating[] = [
    0, 1000, 1200, 1400, 1600, 1800, 2000, 2200, 2500,
] as const;

export const liTimeControls: TimeControl[] = [
    "ultraBullet",
    "bullet",
    "blitz",
    "rapid",
    "classical",
    "correspondence",
] as const;

export const avgRatingsToRatings: Record<LiDbAvgRating, LiDbRating[]> = {
    500: [0],
    1100: [1000],
    1300: [1200],
    1500: [1400],
    1700: [1600],
    1900: [1800],
    2100: [2000],
    2300: [2200, 2500],
};
