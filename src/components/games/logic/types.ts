import { Player } from "@/lib/types/types";

export const sites = { lichess: "Lichess", chesscom: "Chess.com" } as const;
export type Site = keyof typeof sites;

export const speeds = {
    all: "All time controls",
    bullet: "Bullet",
    blitz: "Blitz",
    rapid: "Rapid and slower",
} as const;
export type Speed = keyof typeof speeds;

export type GamesQuery = { site: Site; username: string; speed: Speed };

export type Game = {
    url: string;
    color: Player;
    opponent: string;
    /** Points of the user: a win is 1, a draw is 0.5 */
    points: 0 | 0.5 | 1;
    playedAt: number;
    /** In standard notation, from the starting position */
    moves: string[];
};

export type GameCheck = { query: GamesQuery; checkedAt: number; games: Game[] };
