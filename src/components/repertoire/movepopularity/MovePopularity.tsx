import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useDebouncedRequest } from "@/lib/hooks/useDebouncedRequest";
import { DbType, MovePopualritySettings } from "@/lib/types/types";
import { Dispatch, SetStateAction, useCallback, useState } from "react";
import { CiSettings } from "react-icons/ci";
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

    const activeOptionClasses = [
        styles["db-option"],
        styles["active-db-option"],
    ].join(" ");

    const getDbOptionClass = (isActive: boolean) =>
        isActive ? activeOptionClasses : styles["db-option"];

    const isPlayersDb = db === "players";

    return (
        <div className={styles["move-popularity"]}>
            <div className={styles["popular-moves-title"]}>Popular moves</div>
            <div className={styles["opening-name"]}>
                {popularMoves?.opening && popularMoves.opening.name}
            </div>
            <div className={styles["db-options"]}>
                <div
                    className={getDbOptionClass(isPlayersDb)}
                    onClick={() => setDb("players")}
                >
                    <div className={styles["db-option"]}>Players</div>
                    {isPlayersDb && (
                        <CiSettings
                            className={styles["toggle-settings"]}
                            data-testid="ci-settings-icon"
                            onClick={() => setToggleSettings((p) => !p)}
                        />
                    )}
                </div>
                <div
                    className={getDbOptionClass(!isPlayersDb)}
                    onClick={() => setDb("masters")}
                >
                    <div className={styles["db-option"]}>Masters</div>
                </div>
            </div>
            {db === "players" && toggleSettings && (
                <LichessDbSettings
                    settings={settings}
                    setSettings={setSettings}
                />
            )}
            {status === "error" && (!toggleSettings || db === "masters") && (
                <div className={styles["no-move-info"]} role="alert">
                    Couldn&apos;t load moves from Lichess.{" "}
                    <button type="button" onClick={retry}>
                        Try again
                    </button>
                </div>
            )}
            {popularMoves && (!toggleSettings || db === "masters") && (
                <div className={styles["popular-moves-container"]}>
                    <div>
                        {popularMoves.moves.map((move) => {
                            const totalGames =
                                popularMoves.black +
                                popularMoves.draws +
                                popularMoves.white;

                            return (
                                <MoveItem
                                    move={move}
                                    totalGames={totalGames}
                                    key={move.san}
                                />
                            );
                        })}
                        {popularMoves.moves.length === 0 && (
                            <div className={styles["no-move-info"]}>
                                No results for this position. You might be
                                making history!
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MovePopularity;
