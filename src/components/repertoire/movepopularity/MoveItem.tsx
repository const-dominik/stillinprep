import { HintButton } from "@/components/board/MoveHint";
import { usePosition } from "@/lib/context/current-position/PositionContext";
import { LichessPopularMove } from "@/lib/types/types";
import { isInPrep, PrepMove } from "../InPrep";
import { usePlayMove } from "../usePlayMove";
import { calculateMoveStats } from "./logic";
import ResultsRatio from "./ResultsRatio";
import styles from "./styles/MoveItem.module.scss";

const formatShare = (percentage: number) =>
    percentage < 1 ? "<1%" : `${Math.round(percentage)}%`;

const MoveItem = ({
    move,
    totalGames,
}: {
    move: LichessPopularMove;
    totalGames: number;
}) => {
    const { totalGamesForMove, percentage } = calculateMoveStats(
        move,
        totalGames
    );

    const { currentNode } = usePosition();
    const playMove = usePlayMove();

    return (
        <li>
            <HintButton
                node={currentNode}
                san={move.san}
                className={styles["popular-move"]}
                onClick={() => playMove(currentNode, move.san)}
            >
                <PrepMove
                    san={move.san}
                    inPrep={isInPrep(currentNode, move.san)}
                />
                <span className={styles.share}>{formatShare(percentage)}</span>
                <ResultsRatio
                    white={move.white}
                    black={move.black}
                    draws={move.draws}
                />
                <span className={styles.games}>
                    {new Intl.NumberFormat("en-US").format(totalGamesForMove)}
                </span>
            </HintButton>
        </li>
    );
};

export default MoveItem;
