import styles from "./styles/ResultsRatio.module.scss";

const ResultsRatio = ({
    white,
    black,
    draws,
}: {
    white: number;
    black: number;
    draws: number;
}) => {
    const total = white + black + draws;
    const whitePercent = (white / total) * 100;
    const drawsPercent = (draws / total) * 100;
    const blackPercent = (black / total) * 100;

    return (
        <div className={styles.bar}>
            {whitePercent > 0 && (
                <div
                    className={styles.white}
                    style={{ flexBasis: `${whitePercent}%` }}
                    title={`White won ${Math.round(whitePercent)}%`}
                >
                    {whitePercent >= 25 && `${Math.round(whitePercent)}%`}
                </div>
            )}

            {drawsPercent > 0 && (
                <div
                    className={styles.draw}
                    style={{ flexBasis: `${drawsPercent}%` }}
                    title={`Drawn ${Math.round(drawsPercent)}%`}
                >
                    {drawsPercent >= 25 && (
                        <span>{Math.round(drawsPercent)}%</span>
                    )}
                </div>
            )}

            {blackPercent > 0 && (
                <div
                    className={styles.black}
                    style={{ flexBasis: `${blackPercent}%` }}
                    title={`Black won ${Math.round(blackPercent)}%`}
                >
                    {blackPercent >= 25 && `${Math.round(blackPercent)}%`}
                </div>
            )}
        </div>
    );
};

export default ResultsRatio;
