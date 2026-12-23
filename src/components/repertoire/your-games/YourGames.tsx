import { HintButton } from "@/components/board/MoveHint";
import ui from "@/components/ui/ui.module.scss";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { useRepertoire } from "@/lib/context/repertoire/RepertoireContext";
import { useStockfishContext } from "@/lib/context/stockfish/StockfishContext";
import { capitalize } from "@/lib/utils";
import { useState } from "react";
import { LuSettings2 } from "react-icons/lu";
import { isInPrep, PrepMove } from "../InPrep";
import { setLineOnClick } from "../repertoire-utils";
import {
    parseStockfishResponse,
    parseStockfishScore,
} from "../stockfish/logic";
import LoadGamesForm from "./LoadGamesForm";
import { PlayedMove } from "./logic/gamePositions";
import { judgeMove, verdictTexts } from "./logic/judgeMove";
import { useGamePosition } from "./logic/useGamePosition";
import styles from "./YourGames.module.scss";

const SHOWN_MOVES = 3;

const countGames = (count: number) =>
    count === 1 ? "1 game" : `${count} games`;

/** Whether the engine agrees with the move the user usually plays. */
const UsualMove = ({ move }: { move: PlayedMove }) => {
    const { currentNode } = usePosition();
    const { color } = useRepertoire();
    const { checkedMove, multiPV } = useStockfishContext();

    const { san } = move;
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
    const { id: repertoireId, color } = useRepertoire();
    const { currentNode, setCurrentNode, setLastNode } = usePosition();
    const inGames = useGamePosition(currentNode);
    const [isFormOpen, setIsFormOpen] = useState(false);

    const position = inGames?.position;
    const hasMoves = position && position.moves.length > 0;
    const usualMove = inGames?.usualMove;

    return (
        <section className={`${ui.panel} ${styles.container}`}>
            <div className={ui["panel-header"]}>
                <h2 className={ui["panel-title"]}>Your games</h2>
                {(inGames || isFormOpen) && (
                    <button
                        type="button"
                        className={ui["icon-button"]}
                        aria-label="Choose your games"
                        aria-expanded={isFormOpen}
                        title="Choose your games"
                        onClick={() => setIsFormOpen(!isFormOpen)}
                    >
                        <LuSettings2 aria-hidden="true" />
                    </button>
                )}
            </div>
            {isFormOpen ? (
                <LoadGamesForm onDone={() => setIsFormOpen(false)} />
            ) : (
                <div className={styles.content}>
                    {!inGames && (
                        <div className={ui.note}>
                            <p>
                                See what you usually play here, and whether
                                it&apos;s a mistake.
                            </p>
                            <button
                                type="button"
                                className={`${ui.button} ${styles.load}`}
                                onClick={() => setIsFormOpen(true)}
                            >
                                Load your games
                            </button>
                        </div>
                    )}
                    {inGames && !position && (
                        <p className={ui.note}>
                            No more than 5 of your {inGames.totalGames} games as{" "}
                            {capitalize(color)} reached this position.
                        </p>
                    )}
                    {position?.moves.length === 0 && (
                        <p className={ui.note}>
                            {countGames(position.games)} reached this position,
                            but none of the next moves was common.
                        </p>
                    )}
                    {usualMove && <UsualMove move={usualMove} />}
                    {hasMoves && !inGames?.isUsersTurn && (
                        <p className={styles.usual}>Your opponents played:</p>
                    )}
                    {hasMoves && (
                        <ul className={styles.moves}>
                            {position.moves
                                .slice(0, SHOWN_MOVES)
                                .map(({ san, uci, games, points }) => (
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
                                                inPrep={isInPrep(
                                                    currentNode,
                                                    san
                                                )}
                                            />
                                            <span className={styles.results}>
                                                {countGames(games)}, you scored{" "}
                                                {Math.round(
                                                    (points / games) * 100
                                                )}
                                                %
                                            </span>
                                        </HintButton>
                                    </li>
                                ))}
                        </ul>
                    )}
                    {inGames && inGames.unreadableGames > 0 && (
                        <p className={ui.note}>
                            {countGames(inGames.unreadableGames)} had moves the
                            app couldn&apos;t read.
                        </p>
                    )}
                </div>
            )}
        </section>
    );
};

export default YourGames;
