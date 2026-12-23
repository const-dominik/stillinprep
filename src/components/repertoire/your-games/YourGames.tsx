import { HintButton } from "@/components/board/MoveHint";
import { PlayedMove } from "@/components/games/logic/gamePositions";
import { useGamePosition } from "@/components/games/logic/useGamePosition";
import ui from "@/components/ui/ui.module.scss";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { useStockfishContext } from "@/lib/context/stockfish/StockfishContext";
import Link from "next/link";
import { isInPrep, PrepMove } from "../InPrep";
import { setLineOnClick } from "../repertoire-utils";
import {
    parseStockfishResponse,
    parseStockfishScore,
} from "../stockfish/logic";
import { judgeMove, Verdict } from "./logic";
import styles from "./YourGames.module.scss";

const SHOWN_MOVES = 3;

const verdictTexts: Record<Exclude<Verdict, "good">, string> = {
    inaccuracy: "an inaccuracy",
    mistake: "a mistake",
    blunder: "a blunder",
};

/** Whether the engine agrees with the move the user usually plays. */
const UsualMove = ({ move }: { move: PlayedMove }) => {
    const { currentNode } = usePosition();
    const { color } = useRepertoire();
    const { checkedMove, multiPV } = useStockfishContext();

    const san = move.node.getAlgebraicNotation();
    const intro = (
        <>
            You usually play <strong className={styles.san}>{san}</strong> here.
        </>
    );

    const best = multiPV[0];
    if (
        checkedMove?.uci !== move.uci ||
        best?.nodeId !== currentNode.getMoveHash() ||
        !best.line.pv
    ) {
        return <p className={styles.usual}>{intro} Checking it...</p>;
    }

    const verdict = judgeMove(checkedMove.best, checkedMove.score, color);
    if (verdict === "good") {
        return <p className={styles.usual}>{intro} It&apos;s a good move.</p>;
    }

    return (
        <p className={styles.usual}>
            {intro}{" "}
            <span className={styles[verdict]}>
                It&apos;s {verdictTexts[verdict]}
            </span>
            :{" "}
            <strong className={styles.san}>
                {parseStockfishResponse(best.line.pv[0], currentNode.board)}
            </strong>{" "}
            is better ({parseStockfishScore(checkedMove.best)} instead of{" "}
            {parseStockfishScore(checkedMove.score)}).
        </p>
    );
};

/** What the user, or their opponents, played here in their own games. */
const YourGames = () => {
    const { id: repertoireId } = useRepertoire();
    const { currentNode, setCurrentNode, setLastNode } = usePosition();
    const inGames = useGamePosition(currentNode);

    const position = inGames?.position;
    const usualMove = inGames?.usualMove;

    return (
        <section className={`${ui.panel} ${styles.container}`}>
            <div className={ui["panel-header"]}>
                <h2 className={ui["panel-title"]}>Your games</h2>
                {position && (
                    <span className={styles.count}>
                        {position.games}{" "}
                        {position.games === 1 ? "game" : "games"}
                    </span>
                )}
            </div>
            {!inGames && (
                <p className={ui.note}>
                    <Link href="/games">Load your games</Link> to see what you
                    usually play here, and whether it&apos;s a mistake.
                </p>
            )}
            {inGames && !position && (
                <p className={ui.note}>
                    None of your {inGames.totalGames} games with this color
                    reached this position.
                </p>
            )}
            {usualMove && <UsualMove move={usualMove} />}
            {position && !inGames.isUsersTurn && (
                <p className={styles.usual}>Your opponents played:</p>
            )}
            {position && (
                <ul className={styles.moves}>
                    {position.moves
                        .slice(0, SHOWN_MOVES)
                        .map(({ node, uci, games, points }) => {
                            const san = node.getAlgebraicNotation();
                            return (
                                <li key={uci}>
                                    <HintButton
                                        node={currentNode}
                                        san={san}
                                        className={styles.move}
                                        onClick={() =>
                                            setLineOnClick(
                                                setCurrentNode,
                                                setLastNode,
                                                currentNode,
                                                san,
                                                repertoireId
                                            )
                                        }
                                    >
                                        <PrepMove
                                            san={san}
                                            inPrep={isInPrep(currentNode, san)}
                                        />
                                        <span className={styles.results}>
                                            {games}{" "}
                                            {games === 1 ? "game" : "games"},
                                            you scored{" "}
                                            {Math.round((points / games) * 100)}
                                            %
                                        </span>
                                    </HintButton>
                                </li>
                            );
                        })}
                </ul>
            )}
        </section>
    );
};

export default YourGames;
