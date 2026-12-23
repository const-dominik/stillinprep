import { moveToMoveHistory } from "@/lib/utils";
import Link from "next/link";
import { Arrow } from "../board/Arrows";
import StaticBoard from "../board/StaticBoard";
import ui from "../ui/ui.module.scss";
import { MovesTreeNode } from "../utils/MovesTree";
import styles from "./Games.module.scss";
import { GameExit } from "./logic/compareGames";
import { Site, sites } from "./logic/types";

const SHOWN_MOVES = 3;

/** A move with its number: "3.Bb5" or "3...a6" */
const withNumber = (node: MovesTreeNode) =>
    `${node.moveId}${node.player === "white" ? "." : "..."}${node.getAlgebraicNotation()}`;

const listMoves = (nodes: MovesTreeNode[]) => {
    const [first, ...others] = nodes.slice(0, SHOWN_MOVES);
    return [
        withNumber(first),
        ...others.map((node) => node.getAlgebraicNotation()),
    ].join(", ");
};

const toArrow = ({ from, to }: MovesTreeNode, tone: Arrow["tone"]) => ({
    from,
    to,
    tone,
});

/** What happened, and the picture and link that go with it. */
const describe = ({ kind, color, node, played, answers }: GameExit) => {
    const isUsersTurn = node.getCurrentPlayer() === color;

    if (kind === "forgotten") {
        return {
            title: `You played ${listMoves(played)}`,
            detail: `Your repertoire says ${listMoves(answers)}.`,
            action: "See your line",
            arrows: [
                toArrow(played[0], "gap"),
                ...answers.map((answer) => toArrow(answer, "prep")),
            ],
        };
    }
    if (kind === "ended") {
        return {
            title: `Your line ends after ${withNumber(node)}`,
            detail: `Opponents went on with ${listMoves(played)}.`,
            action: "Extend it",
            arrows: [toArrow(played[0], "gap")],
        };
    }
    return {
        // The repertoire can have the reply itself, but nothing after it
        title: `You have no answer to ${withNumber(isUsersTurn ? node : played[0])}`,
        detail: isUsersTurn ? `You played ${listMoves(played)}.` : null,
        action: "Add an answer",
        arrows: isUsersTurn ? [] : [toArrow(played[0], "gap")],
        reply: isUsersTurn ? undefined : played[0].getUci(),
    };
};

const ExitRow = ({ exit, site }: { exit: GameExit; site: Site }) => {
    const { color, repertoire, node, games, lostPoints } = exit;
    const { title, detail, action, arrows, reply } = describe(exit);

    const count = (points: number) =>
        games.filter((game) => game.points === points).length;

    const params = new URLSearchParams();
    const line = moveToMoveHistory(node, ",");
    if (line) params.set("line", line);
    if (reply) params.set("reply", reply);

    return (
        <li className={styles.exit}>
            <div className={styles.picture}>
                <StaticBoard
                    board={node.board}
                    flipped={color === "black"}
                    lastMove={node.parent === node ? undefined : node}
                    arrows={arrows}
                />
            </div>
            <div className={styles.content}>
                <h3 className={styles["exit-title"]}>{title}</h3>
                {detail && <p>{detail}</p>}
                <p className={styles.line}>
                    {node.getLastMoves(8) || "Starting position"}
                </p>
                <p className={styles.results}>
                    <span className={styles.lost}>
                        {lostPoints} {lostPoints === 1 ? "point" : "points"}{" "}
                        dropped
                    </span>{" "}
                    in {games.length} {games.length === 1 ? "game" : "games"}:{" "}
                    {count(1)} won, {count(0.5)} drawn, {count(0)} lost
                </p>
                <div className={styles.actions}>
                    <Link
                        href={`/repertoire/${repertoire.id}?${params}`}
                        className={ui.button}
                        aria-label={`${action} in ${repertoire.name}: ${title}`}
                    >
                        {action}
                    </Link>
                    <a
                        href={games[0].url}
                        target="_blank"
                        rel="noreferrer"
                        className={styles["game-link"]}
                    >
                        Latest game on {sites[site]}
                    </a>
                </div>
            </div>
        </li>
    );
};

export default ExitRow;
