import type { DbRepertoire } from "./types/backend-types";

export const MIN_DEPTH = 1;
export const MAX_DEPTH = 30;

export const getBaseDbRepertoire = (
    color: "white" | "black"
): DbRepertoire => ({
    paths: [],
    timeControls: "rapid,classical",
    ratings: "1700,1900,2100",
    depth: "15",
    color,
});
