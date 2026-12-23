"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import AppHeader from "../ui/AppHeader";
import ui from "../ui/ui.module.scss";
import { Field, FormStatus } from "../utils/Utils";
import styles from "./Games.module.scss";
import GamesReport from "./GamesReport";
import {
    fetchGames,
    MAX_GAMES,
    PlayerNotFoundError,
    TooManyRequestsError,
} from "./logic/fetchGames";
import { saveCheck, useSavedCheck } from "./logic/savedCheck";
import { GamesQuery, Site, sites, Speed, speeds } from "./logic/types";

const defaultQuery: GamesQuery = {
    site: "lichess",
    username: "",
    speed: "all",
};

const getErrorMessage = (error: unknown, { site, username }: GamesQuery) => {
    if (error instanceof PlayerNotFoundError) {
        return `${sites[site]} has no player called "${username}".`;
    }
    if (error instanceof TooManyRequestsError) {
        return `${sites[site]} is limiting requests from you. Wait a minute, then try again.`;
    }
    return `Couldn't load games from ${sites[site]}. Check your connection, then try again.`;
};

const GamesPage = () => {
    // Saved, so repertoires can show what was played, and so coming back here
    // shows the report again without downloading the games
    const check = useSavedCheck();
    const [changes, setChanges] = useState<Partial<GamesQuery>>({});
    const { site, username, speed } = {
        ...defaultQuery,
        ...check?.query,
        ...changes,
    };

    const [loadedGames, setLoadedGames] = useState<number | null>(null);
    const [error, setError] = useState("");
    const isLoading = loadedGames !== null;

    const request = useRef<AbortController>(null);
    useEffect(() => () => request.current?.abort(), []);

    const change = (changed: Partial<GamesQuery>) =>
        setChanges((previous) => ({ ...previous, ...changed }));

    const onSubmit = async (event: FormEvent) => {
        event.preventDefault();
        const query = {
            site,
            speed,
            username: username.trim().replace(/^@/, ""),
        };
        if (!/^[\w-]{2,30}$/.test(query.username)) {
            setError(`Enter your ${sites[site]} username.`);
            return;
        }

        request.current?.abort();
        const controller = new AbortController();
        request.current = controller;
        setError("");
        setLoadedGames(0);

        try {
            const games = await fetchGames(
                query,
                controller.signal,
                setLoadedGames
            );
            if (controller.signal.aborted) return;
            saveCheck({ query, games, checkedAt: Date.now() });
        } catch (e) {
            if (controller.signal.aborted) return;
            console.error("Loading games failed:", e);
            setError(getErrorMessage(e, query));
        }
        setLoadedGames(null);
    };

    return (
        <>
            <AppHeader section="games" />
            <main className={styles.page}>
                <h1 className={styles.title}>Check your real games</h1>
                <p className={styles.intro}>
                    See where your last {MAX_GAMES} rated games left your
                    repertoires, and which gaps cost you the most points.
                </p>
                <form className={styles.form} onSubmit={onSubmit} noValidate>
                    <div
                        className={ui.segments}
                        role="group"
                        aria-label="Where you play"
                    >
                        {(Object.keys(sites) as Site[]).map((id) => (
                            <button
                                key={id}
                                type="button"
                                className={ui.segment}
                                aria-pressed={site === id}
                                onClick={() => change({ site: id })}
                            >
                                {sites[id]}
                            </button>
                        ))}
                    </div>
                    <Field label={`${sites[site]} username`}>
                        {(props) => (
                            <input
                                {...props}
                                className={ui.input}
                                value={username}
                                onChange={({ target }) =>
                                    change({ username: target.value })
                                }
                                autoCapitalize="none"
                                autoCorrect="off"
                                autoComplete="off"
                                spellCheck={false}
                            />
                        )}
                    </Field>
                    <Field label="Time control">
                        {(props) => (
                            <select
                                {...props}
                                className={ui.input}
                                value={speed}
                                onChange={({ target }) =>
                                    change({ speed: target.value as Speed })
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
                    <button
                        type="submit"
                        className={`${ui.button} ${ui.primary}`}
                        disabled={isLoading}
                    >
                        Check my games
                    </button>
                </form>
                <FormStatus error={error} />
                {isLoading && (
                    <p role="status" className={styles.note}>
                        {loadedGames === 0
                            ? "Loading your games..."
                            : `Loading your games... ${loadedGames} so far`}
                    </p>
                )}
                {check && !isLoading && !error && (
                    <GamesReport key={check.checkedAt} {...check} />
                )}
            </main>
        </>
    );
};

export default GamesPage;
