import { createRepertoireFromLines } from "@/lib/actions/repertoire";
import { Player } from "@/lib/types/types";
import { moveToMoveHistory, toggleArrayItem } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { FormEvent, useId, useMemo, useState } from "react";
import StaticBoard from "../board/StaticBoard";
import { verdictTexts } from "../repertoire/your-games/logic";
import ColorChoice from "../repertoires-management/repertoire-option/ColorChoice";
import ui from "../ui/ui.module.scss";
import { Field, FormStatus } from "../utils/Utils";
import styles from "./Games.module.scss";
import {
    getGamePositions,
    getUsualLines,
    UsualLine,
} from "./logic/gamePositions";
import { Game } from "./logic/types";
import { getMoveKey, getOwnMoves, useMoveChecks } from "./logic/useMoveChecks";

const defaultNames = {
    white: "What I play as White",
    black: "What I play as Black",
};

/** Turns the moves someone usually plays into a repertoire they can review. */
const RepertoireBuilder = ({
    games,
    isOpenAtFirst,
}: {
    games: Game[];
    isOpenAtFirst: boolean;
}) => {
    const contentId = useId();
    const [isOpen, setIsOpen] = useState(isOpenAtFirst);
    const [color, setColor] = useState<Player>("white");
    const [names, setNames] = useState(defaultNames);
    const [skipped, setSkipped] = useState<string[]>([]);
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState("");
    const router = useRouter();

    const lines = useMemo(
        () =>
            isOpen ? getUsualLines(getGamePositions(games, color), color) : [],
        [isOpen, games, color]
    );
    const { mistakes, checked, total, hasFailed } = useMoveChecks(lines, color);
    const mistakesIn = ({ node }: UsualLine) =>
        getOwnMoves(node, color).flatMap(
            (move) => mistakes.get(getMoveKey(move)) ?? []
        );
    const badLines = lines
        .filter((line) => !skipped.includes(line.id))
        .filter((line) =>
            // Inaccuracies are often a choice, such as a gambit
            mistakesIn(line).some(({ verdict }) => verdict !== "inaccuracy")
        );

    const chosen = lines.filter(({ id }) => !skipped.includes(id));
    const name = names[color].trim();

    const onSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setIsCreating(true);
        setError("");

        const response = await createRepertoireFromLines({
            name,
            color,
            lines: chosen.map(({ node }) => moveToMoveHistory(node).split(" ")),
        }).catch(() => null);

        if (response?.success && response.value) {
            router.push(`/repertoire/${response.value.id}`);
            return;
        }
        setError(
            "The repertoire wasn't created. Check your connection and try again."
        );
        setIsCreating(false);
    };

    return (
        <section className={styles.builder}>
            <button
                type="button"
                className={ui.button}
                aria-expanded={isOpen}
                aria-controls={contentId}
                onClick={() => setIsOpen(!isOpen)}
            >
                Build a repertoire from these games
            </button>
            <form
                id={contentId}
                className={styles["builder-form"]}
                hidden={!isOpen}
                onSubmit={onSubmit}
            >
                <p>
                    These are the moves you play most often, against replies you
                    met in at least 3 games. Clear the lines you don&apos;t want
                    to keep.
                </p>
                <div className={styles["builder-color"]}>
                    <ColorChoice color={color} setColor={setColor} />
                </div>
                {lines.length === 0 ? (
                    <p className={styles.note}>
                        There aren&apos;t enough games with this color that
                        started the same way.
                    </p>
                ) : (
                    <>
                        <div className={styles.checks}>
                            <p role="status">
                                {hasFailed
                                    ? "Stockfish couldn't check these moves for mistakes."
                                    : checked < total
                                      ? `Checking for mistakes: ${checked} of ${total} moves...`
                                      : mistakes.size === 0
                                        ? "Stockfish found no mistakes in these moves."
                                        : "Stockfish checked every move."}
                            </p>
                            {badLines.length > 0 && (
                                <button
                                    type="button"
                                    className={ui.button}
                                    onClick={() =>
                                        setSkipped([
                                            ...skipped,
                                            ...badLines.map(({ id }) => id),
                                        ])
                                    }
                                >
                                    Leave out {badLines.length}{" "}
                                    {badLines.length === 1 ? "line" : "lines"}{" "}
                                    with mistakes
                                </button>
                            )}
                        </div>
                        <ul className={styles["usual-lines"]}>
                            {lines.map((line) => {
                                const { id, node, games } = line;
                                return (
                                    <li key={id}>
                                        <label className={styles["usual-line"]}>
                                            <input
                                                type="checkbox"
                                                checked={!skipped.includes(id)}
                                                onChange={() =>
                                                    setSkipped(
                                                        toggleArrayItem(
                                                            id,
                                                            skipped
                                                        )
                                                    )
                                                }
                                            />
                                            <span
                                                className={
                                                    styles["line-picture"]
                                                }
                                            >
                                                <StaticBoard
                                                    board={node.board}
                                                    flipped={color === "black"}
                                                    lastMove={node}
                                                />
                                            </span>
                                            <span>
                                                <span className={styles.line}>
                                                    {node.getLastMoves(
                                                        Infinity
                                                    )}
                                                </span>
                                                <span
                                                    className={styles.results}
                                                >
                                                    {" "}
                                                    {games} games
                                                </span>
                                                {mistakesIn(line).map(
                                                    ({
                                                        move,
                                                        best,
                                                        verdict,
                                                    }) => (
                                                        <span
                                                            key={move}
                                                            className={`${styles.found} ${styles[verdict]}`}
                                                        >
                                                            {move} is{" "}
                                                            {
                                                                verdictTexts[
                                                                    verdict
                                                                ]
                                                            }
                                                            : {best} is better.
                                                        </span>
                                                    )
                                                )}
                                            </span>
                                        </label>
                                    </li>
                                );
                            })}
                        </ul>
                        <div className={styles["builder-save"]}>
                            <Field label="Repertoire name">
                                {(props) => (
                                    <input
                                        {...props}
                                        className={ui.input}
                                        value={names[color]}
                                        maxLength={100}
                                        autoComplete="off"
                                        onChange={({ target }) =>
                                            setNames({
                                                ...names,
                                                [color]: target.value,
                                            })
                                        }
                                    />
                                )}
                            </Field>
                            <button
                                type="submit"
                                className={`${ui.button} ${ui.primary}`}
                                disabled={
                                    !name || chosen.length === 0 || isCreating
                                }
                            >
                                Create with {chosen.length}{" "}
                                {chosen.length === 1 ? "line" : "lines"}
                            </button>
                        </div>
                        <FormStatus error={error} />
                    </>
                )}
            </form>
        </section>
    );
};

export default RepertoireBuilder;
