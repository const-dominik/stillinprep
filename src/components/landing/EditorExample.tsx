import { PrepMove } from "@/components/repertoire/InPrep";
import ResultsRatio from "@/components/repertoire/movepopularity/ResultsRatio";
import moveStyles from "@/components/repertoire/movepopularity/styles/MoveItem.module.scss";
import ui from "@/components/ui/ui.module.scss";
import { Pieces } from "@/lib/types/types";
import { FENToChessboard, pieceAssets } from "@/lib/utils";
import Image from "next/image";
import styles from "./EditorExample.module.scss";

// 1. e4 c6 2. d4 d5 3. f3 dxe4 4. fxe4 e5
const board = FENToChessboard("rnbqkbnr/pp3ppp/2p5/4p3/3PP3/8/PPP3PP/RNBQKBNR");

// Lichess results for this position, taken from the app
const moves = [
    { san: "Nf3", share: "83%", games: "63,871", white: 53, black: 42 },
    { san: "c3", share: "9%", games: "6,579", white: 34, black: 63 },
    { san: "dxe5", share: "3%", games: "2,180", white: 34, black: 60 },
    { san: "d5", share: "2%", games: "1,790", white: 29, black: 68 },
    { san: "Be3", share: "1%", games: "1,147", white: 41, black: 54 },
    { san: "Bc4", share: "1%", games: "907", white: 44, black: 52 },
];

const EditorExample = () => (
    <figure className={styles.example}>
        <div
            className={styles.board}
            role="img"
            aria-label="Chessboard after 1. e4 c6 2. d4 d5 3. f3 dxe4 4. fxe4 e5"
        >
            {board.flatMap((row, y) =>
                row.map((piece, x) => (
                    <div
                        key={`${x}${y}`}
                        className={(x + y) % 2 ? styles.dark : styles.light}
                    >
                        {piece !== Pieces.EMPTY && (
                            <Image
                                src={pieceAssets[piece]}
                                alt=""
                                width={64}
                                height={64}
                                priority
                            />
                        )}
                    </div>
                ))
            )}
        </div>
        <figcaption className={`${ui.panel} ${styles.moves}`}>
            <p className={styles.opening}>
                Caro-Kann Defense: Maróczy Variation
            </p>
            <ul>
                {moves.map(({ san, share, games, white, black }) => (
                    <li key={san} className={moveStyles["popular-move"]}>
                        <PrepMove san={san} inPrep={san === "Nf3"} />
                        <span className={moveStyles.share}>{share}</span>
                        <ResultsRatio
                            white={white}
                            draws={100 - white - black}
                            black={black}
                        />
                        <span className={moveStyles.games}>{games}</span>
                    </li>
                ))}
            </ul>
        </figcaption>
    </figure>
);

export default EditorExample;
