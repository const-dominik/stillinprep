import styles from "./SaveError.module.scss";
import ui from "./ui.module.scss";

/** Says that something wasn't saved, with a way to save it again. */
const SaveError = ({
    message,
    onRetry,
}: {
    message: string | null;
    onRetry?: () => void;
}) =>
    message && (
        <div className={styles.container} role="alert">
            <p className={ui.error}>{message}</p>
            {onRetry && (
                <button type="button" className={ui.button} onClick={onRetry}>
                    Try again
                </button>
            )}
        </div>
    );

export default SaveError;
