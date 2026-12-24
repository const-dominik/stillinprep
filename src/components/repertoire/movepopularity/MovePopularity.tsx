import SaveError from "@/components/ui/SaveError";
import ui from "@/components/ui/ui.module.scss";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useDebouncedRequest } from "@/lib/hooks/useDebouncedRequest";
import { useSaveSetting } from "@/lib/hooks/useSaveSetting";
import { DbType, MovePopualritySettings } from "@/lib/types/types";
import { Dispatch, SetStateAction, useCallback, useState } from "react";
import { LuSettings2 } from "react-icons/lu";
import LichessDbSettings from "./LichessDbSettings";
import { getPopularMoves } from "./logic";
import MoveItem from "./MoveItem";
import styles from "./styles/MovePopularity.module.scss";

const MovePopularity = ({
    settings,
    setSettings,
}: {
    settings: MovePopualritySettings;
    setSettings: Dispatch<SetStateAction<MovePopualritySettings>>;
}) => {
    const { currentNode } = usePosition();

    const [db, setDb] = useState<DbType>("players");

    const [toggleSettings, setToggleSettings] = useState(false);

    // here and not in the form, which can be closed before they're saved
    const timeControls = useSaveSetting(
        "timeControls",
        settings.timeControls.join(",")
    );
    const ratings = useSaveSetting("ratings", settings.ratings.join(","));

    const loadMoves = useCallback(
        (signal: AbortSignal) =>
            getPopularMoves(db, settings, currentNode, signal),
        [db, settings, currentNode]
    );
    const {
        data: popularMoves,
        status,
        retry,
    } = useDebouncedRequest(loadMoves, 200);

    const isPlayersDb = db === "players";
    const showSettings = isPlayersDb && toggleSettings;
    const totalGames = popularMoves
        ? popularMoves.black + popularMoves.draws + popularMoves.white
        : 0;

    return (
        <section className={`${ui.panel} ${styles["move-popularity"]}`}>
            <div className={ui["panel-header"]}>
                <h2 className={ui["panel-title"]}>Popular moves</h2>
                {isPlayersDb && (
                    <button
                        type="button"
                        className={ui["icon-button"]}
                        aria-label="Filter by rating and time control"
                        aria-expanded={toggleSettings}
                        title="Filter by rating and time control"
                        data-testid="ci-settings-icon"
                        onClick={() => setToggleSettings((p) => !p)}
                    >
                        <LuSettings2 aria-hidden="true" />
                    </button>
                )}
            </div>
            <div className={styles["db-options"]}>
                <div
                    className={ui.segments}
                    role="group"
                    aria-label="Whose games to count"
                >
                    <button
                        type="button"
                        className={ui.segment}
                        aria-pressed={isPlayersDb}
                        onClick={() => setDb("players")}
                    >
                        Players
                    </button>
                    <button
                        type="button"
                        className={ui.segment}
                        aria-pressed={!isPlayersDb}
                        onClick={() => setDb("masters")}
                    >
                        Masters
                    </button>
                </div>
            </div>
            <SaveError
                message={timeControls.error}
                onRetry={timeControls.retry}
            />
            <SaveError message={ratings.error} onRetry={ratings.retry} />
            {showSettings && (
                <LichessDbSettings
                    settings={settings}
                    setSettings={setSettings}
                />
            )}
            {!showSettings && (
                <div className={styles["popular-moves-container"]}>
                    {popularMoves?.opening && (
                        <p className={styles["opening-name"]}>
                            {popularMoves.opening.name}
                        </p>
                    )}
                    {popularMoves && (
                        <div className={styles.list}>
                            <ul>
                                {popularMoves.moves.map((move) => (
                                    <MoveItem
                                        move={move}
                                        totalGames={totalGames}
                                        key={move.san}
                                    />
                                ))}
                            </ul>
                        </div>
                    )}
                    {popularMoves?.moves.length === 0 && (
                        <p className={ui.note}>
                            No games reached this position with these filters.
                        </p>
                    )}
                    {status === "loading" && (
                        <p className={ui.note}>Loading games...</p>
                    )}
                    {status === "error" && (
                        <div className={ui.note} role="alert">
                            <p>Couldn&apos;t load games from Lichess.</p>
                            <button
                                type="button"
                                className={`${ui.button} ${styles.retry}`}
                                onClick={retry}
                            >
                                Try again
                            </button>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
};

export default MovePopularity;
