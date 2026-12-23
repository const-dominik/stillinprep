import Link from "next/link";
import { RepertoireMoves, RepertoirePicture } from "./RepertoirePicture";
import styles from "./styles.module.scss";

const ListElement = ({
    name,
    owner,
    color,
    accessMode,
    id,
}: {
    name: string;
    id: string;
    owner: string;
    color: "white" | "black";
    accessMode?: "readonly" | "edit";
}) => (
    <li className={styles.row}>
        <div className={styles.picture}>
            <RepertoirePicture id={id} color={color} />
        </div>
        <div className={styles.name}>
            <Link href={`/repertoire/${id}`} className={styles.link}>
                {name}
            </Link>
            <p className={styles.moves}>
                <RepertoireMoves id={id} />
            </p>
        </div>
        <span className={styles.meta}>
            <span>{owner}</span>
            {accessMode && (
                <span data-testid={accessMode}>
                    {accessMode === "readonly" ? "View only" : "Can edit"}
                </span>
            )}
        </span>
    </li>
);

export default ListElement;
