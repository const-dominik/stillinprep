import { MovesTreeNode } from "@/components/utils/MovesTree";
import { LuCheck } from "react-icons/lu";
import styles from "./InPrep.module.scss";

// The app writes castling as 0-0, Lichess writes it as O-O.
const normalize = (san: string) => san.replaceAll("O", "0");

export const isInPrep = (node: MovesTreeNode, san: string) =>
    node.children.some(
        (child) => normalize(child.getAlgebraicNotation()) === normalize(san)
    );

/** A move in notation, marked when the repertoire already has it. */
export const PrepMove = ({ san, inPrep }: { san: string; inPrep: boolean }) =>
    inPrep ? (
        <span className={styles["in-prep"]} title="In your repertoire">
            <span>{san}</span>
            <LuCheck role="img" aria-label="in your repertoire" />
        </span>
    ) : (
        <span className={styles.san}>{san}</span>
    );
