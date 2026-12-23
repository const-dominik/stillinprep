import { ListedRepertoire } from "./listed";
import { RepertoireMoves, RepertoirePicture } from "./RepertoirePicture";
import styles from "./styles/Preview.module.scss";

/** The board next to the list, with the repertoire you point at. */
const Preview = ({ repertoire }: { repertoire: ListedRepertoire }) => {
    const { id, name, color } = repertoire;

    return (
        <aside className={styles.preview} aria-label="Preview">
            <RepertoirePicture id={id} color={color} />
            <div>
                <p className={styles.name}>{name}</p>
                <p className={styles.moves}>
                    <RepertoireMoves id={id} emptyText="No moves yet" />
                </p>
            </div>
        </aside>
    );
};

export default Preview;
