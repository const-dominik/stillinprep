import { gameSpeeds } from "@/lib/schema";
import { Player } from "@/lib/types/types";

export const sites = { lichess: "Lichess", chesscom: "Chess.com" } as const;
export type Site = keyof typeof sites;

export const speeds: Record<Speed, string> = {
    all: "All time controls",
    bullet: "Bullet",
    blitz: "Blitz",
    rapid: "Rapid and slower",
};
export type Speed = (typeof gameSpeeds)[number];

export type Game = {
    color: Player;
    /** Points of the user: a win is 1, a draw is 0.5 */
    points: 0 | 0.5 | 1;
    /** The opening in standard notation, from the starting position */
    moves: string[];
};
