import { getOwnedLines } from "@/lib/actions/repertoire";
import { useDebouncedRequest } from "@/lib/hooks/useDebouncedRequest";
import Link from "next/link";
import { useCallback, useState } from "react";
import ui from "../ui/ui.module.scss";
import ExitRow from "./ExitRow";
import styles from "./Games.module.scss";
import RepertoireBuilder from "./RepertoireBuilder";
import { compareGames, Comparison } from "./logic/compareGames";
import { GameCheck, sites } from "./logic/types";

const SHOWN_AT_FIRST = 10;

const countGames = (count: number) =>
    count === 1 ? "1 game" : `${count} games`;

/** Games that say nothing about the prep, and why. */
const getSkipped = ({
    withoutPrep,
    otherOpenings,
    unreadableGames,
}: Comparison) => {
    const notes = [];
    for (const [color, name] of [
        ["white", "White"],
        ["black", "Black"],
    ] as const) {
        if (withoutPrep[color] > 0) {
            notes.push(
                `${countGames(withoutPrep[color])} as ${name}, because you have no ${name} repertoire with moves in it`
            );
        }
        if (otherOpenings[color] > 0) {
            notes.push(
                `${countGames(otherOpenings[color])} as ${name} where you chose an opening that isn't in your repertoires`
            );
        }
    }
    if (unreadableGames > 0) {
        notes.push(
            `${countGames(unreadableGames)} with moves the app couldn't read`
        );
    }
    return notes;
};

const GamesReport = ({ query, games, checkedAt }: GameCheck) => {
    const [showsAll, setShowsAll] = useState(false);

    // Loaded again on every visit, so gaps that were just filled disappear
    const compare = useCallback(async () => {
        const response = await getOwnedLines();
        if (!response.success || !response.value) {
            throw new Error("Repertoires didn't load.");
        }
        return compareGames(games, response.value);
    }, [games]);
    const { data, status, retry } = useDebouncedRequest(compare, 0);

    if (games.length === 0) {
        return (
            <p className={styles.note} role="status">
                {query.username} has no recent rated games on{" "}
                {sites[query.site]} with this time control.
            </p>
        );
    }
    if (status === "loading") {
        return (
            <p className={styles.note} role="status">
                Comparing {countGames(games.length)} with your repertoires...
            </p>
        );
    }
    if (status === "error") {
        return (
            <div className={styles.note} role="alert">
                <p>Your repertoires didn&apos;t load.</p>
                <button type="button" className={ui.button} onClick={retry}>
                    Try again
                </button>
            </div>
        );
    }

    const { exits, checkedGames, movesInPrep } = data;
    const skipped = getSkipped(data);
    const shown = showsAll ? exits : exits.slice(0, SHOWN_AT_FIRST);

    return (
        <section className={styles.report} aria-label="Report">
            {checkedGames > 0 ? (
                <p className={styles.summary} role="status">
                    In {countGames(checkedGames)} by {query.username}, you
                    played {movesInPrep.toFixed(1)} moves from your repertoires
                    on average.
                </p>
            ) : (
                <p className={styles.summary} role="status">
                    None of these games can be compared with your repertoires
                    yet.{" "}
                    <Link href="/repertoire">Add the openings you play</Link> or
                    build a repertoire from these games.
                </p>
            )}
            <p className={styles.explanation}>
                Games loaded on{" "}
                {new Intl.DateTimeFormat("en-US", {
                    dateStyle: "medium",
                }).format(checkedAt)}
                . Check again to include newer ones.
            </p>
            {skipped.length > 0 && (
                <div className={styles.skipped}>
                    <p>Not counted:</p>
                    <ul>
                        {skipped.map((note) => (
                            <li key={note}>{note}</li>
                        ))}
                    </ul>
                </div>
            )}
            <RepertoireBuilder
                games={games}
                isOpenAtFirst={checkedGames === 0}
            />
            {exits.length > 0 && (
                <>
                    <h2 className={styles.heading}>Where you left your prep</h2>
                    <p className={styles.explanation}>
                        Sorted by the points you dropped in those games: 1 for a
                        loss, 0.5 for a draw.
                    </p>
                    <ol className={styles.exits}>
                        {shown.map((exit) => (
                            <ExitRow
                                key={`${exit.kind}${exit.games[0].url}`}
                                exit={exit}
                                site={query.site}
                            />
                        ))}
                    </ol>
                    {exits.length > shown.length && (
                        <button
                            type="button"
                            className={ui.button}
                            onClick={() => setShowsAll(true)}
                        >
                            Show all {exits.length}
                        </button>
                    )}
                </>
            )}
        </section>
    );
};

export default GamesReport;
