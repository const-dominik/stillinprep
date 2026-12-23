import { getPgnMoves } from "@/components/utils/pgn";
import { z } from "zod";
import { Game, GamesQuery, Speed } from "./types";

export const MAX_GAMES = 200;

// Someone who rarely plays would otherwise need a request for every month
const MAX_MONTHS = 12;

export class PlayerNotFoundError extends Error {}
export class TooManyRequestsError extends Error {}

type OnProgress = (loadedGames: number) => void;

const RETRY_DELAYS = [1000, 3000];

/**
 * Chess.com sometimes leaves out the header that lets a browser read the
 * response, which looks like a lost connection. The next try usually works.
 */
const fetchWithRetries = async (url: string, init: RequestInit) => {
    for (const delay of RETRY_DELAYS) {
        try {
            return await fetch(url, init);
        } catch (e) {
            if (init.signal?.aborted) throw e;
            await new Promise((resolve) => setTimeout(resolve, delay));
        }
    }
    return fetch(url, init);
};

/*
 * Both sites are asked straight from the browser. Their limits count requests
 * per address, so people don't use up each other's, and usernames never reach
 * our server.
 */
const request = async (url: string, init: RequestInit) => {
    const response = await fetchWithRetries(url, init);
    if (response.status === 404 || response.status === 410) {
        throw new PlayerNotFoundError();
    }
    if (response.status === 429) throw new TooManyRequestsError();
    if (!response.ok) throw new Error(`${url} returned ${response.status}`);
    return response;
};

// === LICHESS ===

const lichessSpeeds: Record<Speed, string> = {
    all: "ultraBullet,bullet,blitz,rapid,classical,correspondence",
    bullet: "ultraBullet,bullet",
    blitz: "blitz",
    rapid: "rapid,classical,correspondence",
};

const LichessPlayer = z.object({
    user: z.object({ id: z.string(), name: z.string() }).optional(),
});

const LichessGame = z.object({
    id: z.string(),
    variant: z.string(),
    createdAt: z.number(),
    players: z.object({ white: LichessPlayer, black: LichessPlayer }),
    winner: z.enum(["white", "black"]).optional(),
    moves: z.string().optional(),
});

const parseLichessGame = (line: string, username: string): Game | null => {
    const game = LichessGame.parse(JSON.parse(line));
    if (game.variant !== "standard" || !game.moves) return null;

    const { white, black } = game.players;
    const isWhite = white.user?.id === username.toLowerCase();
    const color = isWhite ? "white" : "black";

    return {
        url: `https://lichess.org/${game.id}${isWhite ? "" : "/black"}`,
        color,
        opponent: (isWhite ? black : white).user?.name ?? "Anonymous",
        points: !game.winner ? 0.5 : game.winner === color ? 1 : 0,
        playedAt: game.createdAt,
        moves: game.moves.split(" "),
    };
};

/** Lichess sends games one per line, about 20 a second. */
const fetchLichessGames = async (
    { username, speed }: GamesQuery,
    signal: AbortSignal,
    onProgress: OnProgress
) => {
    const params = new URLSearchParams({
        max: String(MAX_GAMES),
        rated: "true",
        perfType: lichessSpeeds[speed],
        tags: "false",
        evals: "false",
    });
    const response = await request(
        `https://lichess.org/api/games/user/${username}?${params}`,
        { headers: { Accept: "application/x-ndjson" }, signal }
    );

    const games: Game[] = [];
    const addLine = (line: string) => {
        const game = line.trim() ? parseLichessGame(line, username) : null;
        if (game) games.push(game);
    };

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let rest = "";
    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = (rest + decoder.decode(value, { stream: true })).split(
            "\n"
        );
        rest = lines.pop()!;
        lines.forEach(addLine);
        onProgress(games.length);
    }
    addLine(rest);

    return games;
};

// === CHESS.COM ===

const chesscomSpeeds: Record<Speed, string[]> = {
    all: ["bullet", "blitz", "rapid", "daily"],
    bullet: ["bullet"],
    blitz: ["blitz"],
    rapid: ["rapid", "daily"],
};

const ChesscomPlayer = z.object({ username: z.string(), result: z.string() });

const ChesscomMonth = z.object({
    games: z.array(
        z.object({
            url: z.string().startsWith("https://www.chess.com/"),
            pgn: z.string().optional(),
            rated: z.boolean(),
            rules: z.string(),
            time_class: z.string(),
            end_time: z.number(),
            white: ChesscomPlayer,
            black: ChesscomPlayer,
        })
    ),
});

const ChesscomArchives = z.object({
    archives: z.array(z.string().startsWith("https://api.chess.com/")),
});

const parseChesscomGame = (
    game: z.infer<typeof ChesscomMonth>["games"][number],
    username: string
): Game | null => {
    // A game that starts from another position has a FEN tag
    if (!game.pgn || game.pgn.includes("[FEN ")) return null;

    const isWhite =
        game.white.username.toLowerCase() === username.toLowerCase();
    const [user, opponent] = isWhite
        ? [game.white, game.black]
        : [game.black, game.white];
    const moves = getPgnMoves(game.pgn);
    if (moves.length === 0) return null;

    return {
        url: game.url,
        color: isWhite ? "white" : "black",
        opponent: opponent.username,
        points: user.result === "win" ? 1 : opponent.result === "win" ? 0 : 0.5,
        playedAt: game.end_time * 1000,
        moves,
    };
};

/** Chess.com keeps a file per month, and wants one request at a time. */
const fetchChesscomGames = async (
    { username, speed }: GamesQuery,
    signal: AbortSignal,
    onProgress: OnProgress
) => {
    const load = async (url: string) => (await request(url, { signal })).json();

    const { archives } = ChesscomArchives.parse(
        await load(
            `https://api.chess.com/pub/player/${username.toLowerCase()}/games/archives`
        )
    );

    const games: Game[] = [];
    for (const url of archives.toReversed().slice(0, MAX_MONTHS)) {
        const month = ChesscomMonth.parse(await load(url));
        for (const game of month.games.toReversed()) {
            if (
                !game.rated ||
                game.rules !== "chess" ||
                !chesscomSpeeds[speed].includes(game.time_class)
            ) {
                continue;
            }
            const parsed = parseChesscomGame(game, username);
            if (parsed) games.push(parsed);
            if (games.length === MAX_GAMES) return games;
        }
        onProgress(games.length);
    }
    return games;
};

/** The latest rated games of a player, newest first. */
export const fetchGames = (
    query: GamesQuery,
    signal: AbortSignal,
    onProgress: OnProgress
): Promise<Game[]> =>
    (query.site === "lichess" ? fetchLichessGames : fetchChesscomGames)(
        query,
        signal,
        onProgress
    );
