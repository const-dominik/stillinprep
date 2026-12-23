import ui from "@/components/ui/ui.module.scss";
import Link from "next/link";
import { LuSettings } from "react-icons/lu";
import { Chapter, ListedRepertoire } from "./listed";
import { RepertoireMoves } from "./RepertoirePicture";
import styles from "./styles/Contents.module.scss";

type ContentsProps = {
    chapters: Chapter[];
    /** The one on the board next to the list */
    shownId?: string;
    onPoint: (repertoire: ListedRepertoire) => void;
    onEdit: (id: string) => void;
};

const Entry = ({
    repertoire,
    isShown,
    onPoint,
    onEdit,
}: {
    repertoire: ListedRepertoire;
    isShown: boolean;
    onPoint: () => void;
    onEdit: () => void;
}) => {
    const { id, name, note, isOwned } = repertoire;

    return (
        <li
            className={`${styles.entry} ${isShown ? styles.shown : ""}`}
            onMouseEnter={onPoint}
            onFocus={onPoint}
        >
            <div className={styles.line}>
                <Link href={`/repertoire/${id}`} className={styles.link}>
                    {name}
                </Link>
                <span className={styles.leader} />
                <span className={styles.note}>{note}</span>
                <p className={styles.moves}>
                    <RepertoireMoves id={id} emptyText="No moves yet" />
                </p>
            </div>
            {isOwned && (
                <button
                    type="button"
                    className={`${ui["icon-button"]} ${styles.settings}`}
                    aria-label={`Settings for ${name}`}
                    title="Settings"
                    data-testid="settings"
                    onClick={onEdit}
                >
                    <LuSettings aria-hidden="true" />
                </button>
            )}
        </li>
    );
};

/** Every repertoire you can open, listed like the contents of a book. */
const Contents = ({ chapters, shownId, onPoint, onEdit }: ContentsProps) => (
    <div className={styles.contents}>
        {chapters.map(({ title, emptyText, repertoires }) => (
            <section key={title}>
                <h2 className={styles.title}>{title}</h2>
                {repertoires.length === 0 && (
                    <p className={styles.empty}>{emptyText}</p>
                )}
                <ul>
                    {repertoires.map((repertoire) => (
                        <Entry
                            key={repertoire.id}
                            repertoire={repertoire}
                            isShown={repertoire.id === shownId}
                            onPoint={() => onPoint(repertoire)}
                            onEdit={() => onEdit(repertoire.id)}
                        />
                    ))}
                </ul>
            </section>
        ))}
    </div>
);

export default Contents;
