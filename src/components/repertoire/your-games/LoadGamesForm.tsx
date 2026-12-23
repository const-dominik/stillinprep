import ui from "@/components/ui/ui.module.scss";
import { Field, FormStatus } from "@/components/utils/Utils";
import { deleteGameStats, saveGameStats } from "@/lib/actions/yourGames";
import { useGameStats } from "@/lib/context/game-stats/GameStatsContext";
import { ServerActionResponse } from "@/lib/types/backend-types";
import { GameStats } from "@/lib/types/types";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
    fetchGames,
    PlayerNotFoundError,
    TooManyRequestsError,
} from "./logic/fetchGames";
import { countMoves } from "./logic/gamePositions";
import { Site, sites, Speed, speeds } from "./logic/types";
import styles from "./YourGames.module.scss";

const siteIds = Object.keys(sites) as Site[];
const noProgress: Record<Site, number> = { lichess: 0, chesscom: 0 };

const getErrorMessage = (error: unknown, site: Site, username: string) => {
    if (error instanceof PlayerNotFoundError) {
        return `${sites[site]} has no player called "${username}".`;
    }
    if (error instanceof TooManyRequestsError) {
        return `${sites[site]} is limiting requests from you. Wait a minute, then try again.`;
    }
    return `Couldn't load games from ${sites[site]}. Check your connection, then try again.`;
};

/** Loads games from one or both sites, to use them together. */
const LoadGamesForm = ({ onDone }: { onDone: () => void }) => {
    const { stats, setStats } = useGameStats();
    const [usernames, setUsernames] = useState({
        lichess: stats?.lichess ?? "",
        chesscom: stats?.chesscom ?? "",
    });
    const [speed, setSpeed] = useState<Speed>(stats?.speed ?? "all");
    const [progress, setProgress] = useState<typeof noProgress | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const isBusy = progress !== null || isSaving;

    const request = useRef<AbortController>(null);
    useEffect(() => () => request.current?.abort(), []);

    const save = async (
        action: () => ServerActionResponse<never>,
        changed: GameStats | null
    ) => {
        setError("");
        setIsSaving(true);
        const response = await action().catch(() => null);
        setIsSaving(false);
        if (!response?.success) {
            setError(
                response?.error ??
                    "The change wasn't saved. Check your connection, then try again."
            );
            return;
        }
        setStats(changed);
        onDone();
    };

    const onSubmit = async (event: FormEvent) => {
        event.preventDefault();
        const cleaned = {
            lichess: usernames.lichess.trim().replace(/^@/, ""),
            chesscom: usernames.chesscom.trim().replace(/^@/, ""),
        };
        const chosen = siteIds.filter((site) => cleaned[site]);
        if (chosen.length === 0) {
            setError("Enter at least one username.");
            return;
        }
        const invalid = chosen.find(
            (site) => !/^[\w-]{2,30}$/.test(cleaned[site])
        );
        if (invalid) {
            setError(`That isn't a ${sites[invalid]} username.`);
            return;
        }

        const controller = new AbortController();
        request.current = controller;
        setError("");
        setProgress(noProgress);

        const loadSite = async (site: Site) => {
            try {
                return await fetchGames(
                    { site, username: cleaned[site], speed },
                    controller.signal,
                    (count) =>
                        setProgress((all) => all && { ...all, [site]: count })
                );
            } catch (e) {
                if (!controller.signal.aborted) {
                    console.error("Loading games failed:", e);
                    setError(getErrorMessage(e, site, cleaned[site]));
                    controller.abort();
                }
                return [];
            }
        };

        const games = (await Promise.all(chosen.map(loadSite))).flat();
        setProgress(null);
        if (controller.signal.aborted) return;

        if (games.length === 0) {
            setError("There are no recent rated games with this time control.");
            return;
        }
        const counted = {
            ...cleaned,
            speed,
            loadedAt: Date.now(),
            white: countMoves(games, "white"),
            black: countMoves(games, "black"),
        };
        await save(() => saveGameStats(counted), counted);
    };

    const loadedGames = progress && progress.lichess + progress.chesscom;

    return (
        <form className={styles.form} onSubmit={onSubmit} noValidate>
            {siteIds.map((site) => (
                <Field key={site} label={`${sites[site]} username`}>
                    {(props) => (
                        <input
                            {...props}
                            className={ui.input}
                            value={usernames[site]}
                            onChange={({ target }) =>
                                setUsernames({
                                    ...usernames,
                                    [site]: target.value,
                                })
                            }
                            autoCapitalize="none"
                            autoCorrect="off"
                            autoComplete="off"
                            spellCheck={false}
                        />
                    )}
                </Field>
            ))}
            <Field label="Time control">
                {(props) => (
                    <select
                        {...props}
                        className={ui.input}
                        value={speed}
                        onChange={({ target }) =>
                            setSpeed(target.value as Speed)
                        }
                    >
                        {Object.entries(speeds).map(([id, label]) => (
                            <option key={id} value={id}>
                                {label}
                            </option>
                        ))}
                    </select>
                )}
            </Field>
            <FormStatus error={error} />
            <p role="status" className={styles.results}>
                {loadedGames !== null
                    ? `Loading your games... ${loadedGames || ""}`
                    : stats
                      ? `${stats.white.games + stats.black.games} games, loaded on ${new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(stats.loadedAt)}.`
                      : "Loads up to 200 rated games per site. Only moves that come up in more than 5 games are saved, and only you see how often you played them."}
            </p>
            <div className={styles.buttons}>
                <button
                    type="submit"
                    className={`${ui.button} ${ui.primary}`}
                    disabled={isBusy}
                >
                    Load games
                </button>
                {stats && (
                    <button
                        type="button"
                        className={ui.button}
                        disabled={isBusy}
                        onClick={() => save(deleteGameStats, null)}
                    >
                        Forget games
                    </button>
                )}
            </div>
        </form>
    );
};

export default LoadGamesForm;
