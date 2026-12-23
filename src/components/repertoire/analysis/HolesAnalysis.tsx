import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { useDebouncedRequest } from "@/lib/hooks/useDebouncedRequest";
import { MovePopualritySettings } from "@/lib/types/types";
import { avgRatingsToRatings } from "@/lib/utils";
import { useCallback } from "react";
import { setLineOnClick } from "../repertoire-utils";
import styles from "./HolesAnalysis.module.scss";
import { getFeedbackLines, getLastMove } from "./logic";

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
            const lines = await getFeedbackLines(
                color,
                analysisNode,
                {
                    speeds: timeControls,
                    ratings: ratings.flatMap((rt) => avgRatingsToRatings[rt]),
                },
                signal
            );
            return lines.slice(0, 10);
        },
        [color, analysisNode, timeControls, ratings]
    );
    const { data, status, retry } = useDebouncedRequest(loadLines, 500);
    const lines = data ?? [];

    const onClick = () => {
        setAnalysisNode(currentNode);
        retry();
    };

    return (
        <div className={styles.container}>
            <div className={styles.title}>Repertoire analysis</div>
            <div className={styles.lines}>
                {status === "loading" && <div>Analysing...</div>}
                {status === "error" && (
                    <div role="alert">
                        Couldn&apos;t load statistics from Lichess.
                    </div>
                )}
                {lines.map((lineData, index) => (
                    <div
                        className={styles.line}
                        key={`${lineData.line}${lineData.odds}${index}`}
                        onClick={() =>
                            setLineOnClick(
                                setCurrentNode,
                                setLastNode,
                                lineData.fromNode,
                                getLastMove(lineData.line),
                                repertoireId
                            )
                        }
                    >
                        <div>{lineData.odds} games</div>
                        <div>{lineData.line}</div>
                    </div>
                ))}
            </div>
            <div className={styles["reanalyse-button"]} onClick={onClick}>
                Re-analyse from current move
            </div>
        </div>
    );
};

export default HolesAnalysis;
