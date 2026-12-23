import Link from "next/link";
import ColorPiece from "./ColorPiece";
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
        <span className={styles.piece}>
            <ColorPiece color={color} />
        </span>
        <Link href={`/repertoire/${id}`} className={styles.link}>
            {name}
        </Link>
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
