import { useShowGaps } from "@/components/board/MoveHint";
import ui from "@/components/ui/ui.module.scss";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { useDebouncedRequest } from "@/lib/hooks/useDebouncedRequest";
import { MovePopualritySettings } from "@/lib/types/types";
import { avgRatingsToRatings } from "@/lib/utils";
import { useCallback } from "react";
import { setLineOnClick } from "../repertoire-utils";
import styles from "./HolesAnalysis.module.scss";
import { getRepertoireFeedback } from "./logic";

const HolesAnalysis = ({ settings }: { settings: MovePopualritySettings }) => {
    const { timeControls, ratings } = settings;
    const {
        currentNode,
        analysisNode,
        setAnalysisNode,
        setCurrentNode,
        setLastNode,
    } = usePosition();
    const { id: repertoireId, color } = useRepertoire();

    const loadLines = useCallback(
        async (signal: AbortSignal) => {
            const hasMoves = analysisNode.children.length > 0;
            const feedback = await getRepertoireFeedback(
                color,
                analysisNode,
                {
                    speeds: timeControls,
                    ratings: ratings.flatMap((rt) => avgRatingsToRatings[rt]),
                },
                signal
            );
            return {
                hasMoves,
                ...feedback,
                gaps: feedback.lines.map(({ fromNode, move }) => ({
                    node: fromNode,
                    san: move,
                })),
            };
        },
        [color, analysisNode, timeControls, ratings]
    );
    const { data, status, retry } = useDebouncedRequest(loadLines, 500);

    useShowGaps(data?.gaps);

    const onClick = () => {
        setAnalysisNode(currentNode);
        retry();
    };

    return (
        <section className={`${ui.panel} ${styles.container}`}>
            <div className={ui["panel-header"]}>
                <h2 className={ui["panel-title"]}>Gaps in your prep</h2>
                <button
                    type="button"
                    className={styles["reanalyse-button"]}
                    onClick={onClick}
                    disabled={status === "loading"}
                >
                    Check from here
                </button>
            </div>
            <div className={styles.lines} aria-live="polite">
                {status === "loading" && (
                    <p className={ui.note}>
                        Looking for common replies you have no answer to...
                    </p>
                )}
                {status === "error" && (
                    <p className={ui.note}>
                        Couldn&apos;t load games from Lichess. Wait a minute,
                        then check again.
                    </p>
                )}
                {data?.lines.length === 0 && (
                    <p className={ui.note}>
                        {!data.hasMoves
                            ? "There are no moves to check yet. Play a line on the board, then check again."
                            : data.isComplete
                              ? "No gaps found. You have an answer to every common reply."
                              : `No gaps in the ${data.checkedPositions} most likely positions. The rest weren't checked.`}
                    </p>
                )}
                {data && data.lines.length > 0 && (
                    <ul>
                        {data.lines.map((lineData, index) => (
                            <li
                                key={`${lineData.line}${lineData.odds}${index}`}
                            >
                                <button
                                    type="button"
                                    className={styles.line}
                                    onClick={() =>
                                        setLineOnClick(
                                            setCurrentNode,
                                            setLastNode,
                                            lineData.fromNode,
                                            lineData.move,
                                            repertoireId
                                        )
                                    }
                                >
                                    <span className={styles.moves}>
                                        {lineData.line}
                                    </span>
                                    <span className={styles.odds}>
                                        {lineData.odds} games
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                {data && data.lines.length > 0 && !data.isComplete && (
                    <p className={ui.note}>
                        Only the {data.checkedPositions} most likely positions
                        were checked.
                    </p>
                )}
            </div>
        </section>
    );
};

export default HolesAnalysis;
