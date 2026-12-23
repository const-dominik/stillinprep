import styles from "./styles/DepthControl.module.scss";

const DepthControl = ({
    setDepth,
    depth,
}: {
    setDepth: (n: number) => void;
    depth: number;
}) => {
    return (
        <div
            className={styles["depth-controls"]}
            role="group"
            aria-label="Engine depth"
            title="Higher depth is more accurate and slower"
        >
            <span className={styles["depth-title"]}>Depth</span>
            <button
                type="button"
                className={styles["depth-control-btn"]}
                aria-label="Lower depth"
                disabled={depth <= 1}
                onClick={() => setDepth(depth - 1)}
            >
                -
            </button>
            <output className={styles["depth-display"]}>{depth}</output>
            <button
                type="button"
                className={styles["depth-control-btn"]}
                aria-label="Higher depth"
                onClick={() => setDepth(depth + 1)}
            >
                +
            </button>
        </div>
    );
};

export default DepthControl;
