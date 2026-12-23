import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { useStockfishContext } from "@/lib/context/stockfish/StockfishContext";
import { StockfishEval } from "@/lib/types/types";
import { useState } from "react";
import { parseStockfishScore } from "../stockfish/logic";
import { calculateScoreUnits } from "./logic";
import styles from "./styles/ScoreMeter.module.scss";

const getWhiteHeight = (score: StockfishEval) => {
    if (score.type === "mate") return score.value > 0 ? 8 : 0;
    return calculateScoreUnits(score);
};

const ScoreMeter = () => {
    const { color } = useRepertoire();
    const { multiPV } = useStockfishContext();

    const score = multiPV[0]?.line.score;
    const parsedScore = score && parseStockfishScore(score);

    // Keeps showing the previous score while the next one is calculated
    const [whiteHeight, setWhiteHeight] = useState(4);
    const nextHeight = score ? getWhiteHeight(score) : whiteHeight;
    if (nextHeight !== whiteHeight) setWhiteHeight(nextHeight);

    return (
        <div
            className={
                color === "black"
                    ? `${styles.scoremeter} ${styles.flipped}`
                    : styles.scoremeter
            }
            role="img"
            aria-label={
                parsedScore ? `Evaluation ${parsedScore}` : "No evaluation yet"
            }
            title={parsedScore}
        >
            <div
                className={styles.whitescore}
                data-testid="whitescore"
                style={{ "--score-units": whiteHeight } as React.CSSProperties}
            ></div>
        </div>
    );
};

export default ScoreMeter;
