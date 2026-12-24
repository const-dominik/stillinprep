import { MovesTreeNode } from "@/components/utils/MovesTree";
import { z } from "zod";
import {
    DrawingArgs,
    GameStatsArgs,
    LichessMovePopularityResponse,
    LineMoveSchema,
    OwnedRepertoireData,
    PopularMove,
    SpacedPuzzleSchema,
} from "../schema";

export const enum Pieces {
    EMPTY,

    WHITE_PAWN,
    WHITE_BISHOP,
    WHITE_KNIGHT,
    WHITE_ROOK,
    WHITE_QUEEN,
    WHITE_KING,

    BLACK_PAWN,
    BLACK_BISHOP,
    BLACK_KNIGHT,
    BLACK_ROOK,
    BLACK_QUEEN,
    BLACK_KING,
}

export type Chessboard = Pieces[][];
export type Player = "white" | "black";
export type PiecePosition = [y: number, x: number];
export type CastleType = "short" | "long";
export type CastlingRigths = "both" | "none" | CastleType;
export type Move = {
    from: PiecePosition;
    to: PiecePosition;
};
export type MoveType =
    "normal" | "en passant" | "promotion" | "long castling" | "short castling";

export type BoardRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type BoardFile = "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h";
export type AlgebraicPiece = "" | "K" | "Q" | "N" | "B" | "R";
export type AlgebraicPromotionPieces = "Q" | "N" | "B" | "R";
export type AlgebraicPosition = `${BoardFile}${BoardRank}`;

export type Repertoire = Omit<z.infer<typeof OwnedRepertoireData>, "source">;

export type StockfishAPI = {
    multiPV: Analysis;
    depth: number;
    setDepth: (depth: number) => void;
    /** The move the hook was asked to check, once it's done */
    checkedMove: CheckedMove | null;
};

export type CheckedMove = {
    uci: string;
    score: StockfishEval;
    /** Score of the best move in the same position */
    best: StockfishEval;
};

export type StockfishEval = {
    type: "cp" | "mate";
    value: number;
};

export type ParsedLine = {
    depth?: number;
    seldepth?: number;
    multipv?: number;
    score?: StockfishEval;
    pv?: string[];
};

export type Analysis = {
    line: ParsedLine;
    nodeId: string;
}[];

export type UCIPromotionPiece = "r" | "q" | "n" | "b";

export type Stockfish = Promise<{
    postMessage: (command: string) => void;
    addMessageListener: (cb: (line: string) => void) => void;
    terminate: () => void;
}>;

export type DbType = "players" | "masters";
export type TimeControl =
    | "ultraBullet"
    | "bullet"
    | "blitz"
    | "rapid"
    | "classical"
    | "correspondence";
export type LiDbRating =
    0 | 1000 | 1200 | 1400 | 1600 | 1800 | 2000 | 2200 | 2500;
export type LiDbAvgRating =
    500 | 1100 | 1300 | 1500 | 1700 | 1900 | 2100 | 2300;

export type MovePopualritySettings = {
    timeControls: TimeControl[];
    ratings: LiDbAvgRating[];
};

export type FENAndMove = [string, string];

export type GroupedMoves = {
    moveNumber: number;
    whiteMove: MovesTreeNode;
    blackMove?: MovesTreeNode;
}[];

export type LichessResponse = z.infer<typeof LichessMovePopularityResponse>;
export type LichessPopularMove = z.infer<typeof PopularMove>;
export type LineMove = z.infer<typeof LineMoveSchema>;
export type Line = LineMove[];

export type RepertoireData = {
    id: string;
    timeControls: TimeControl[];
    ratings: LiDbAvgRating[];
    depth: number;
    paths: Line[];
    drawings: Drawings;
    canEdit: boolean;
    /** Only owners can change the settings of a repertoire. */
    isOwner: boolean;
    color: "white" | "black";
};

/** Arrows and circles, by the key of their position (getPositionKey). */
export type Drawings = Record<string, string[]>;
export type DrawingChange = z.infer<typeof DrawingArgs>["change"];

export type PositionContextValue = {
    currentNode: MovesTreeNode;
    lastNode: MovesTreeNode;
    analysisNode: MovesTreeNode;
    root: MovesTreeNode;
    setCurrentNode: (n: MovesTreeNode) => void;
    setLastNode: (n: MovesTreeNode) => void;
    setAnalysisNode: (n: MovesTreeNode) => void;
};

export type PendingPromotion = {
    from: PiecePosition;
    to: PiecePosition;
};

export type SelectedPieceData = {
    position: PiecePosition | null;
    legalMoves: [PiecePosition, MoveType][];
};

export type RegistrationData = {
    nickname: string;
    email: string;
    password: string;
    confirmPassword: string;
};

export type GivenAccess = {
    nickname: string;
    mode: "readonly" | "edit";
};

export type RepertoireEditData = {
    name: string;
    visibility: "private" | "public";
    hasAccess: GivenAccess[];
    color: "white" | "black";
};

export type Puzzle = {
    color: "white" | "black";
    root: MovesTreeNode;
    startingNode: MovesTreeNode;
    targetNode: MovesTreeNode;
    solution: number[];
    newLeaf: MovesTreeNode | null;
};

export type ExplorerOptions = {
    fen: string;
    speeds?: TimeControl[];
    ratings?: number[]; //  [1600, 1800, 2000]
    moves?: number;
    database?: "players" | "masters";
};

export type PuzzleFeedback =
    "other" | "correct" | "wrong" | "shown" | "go" | "done" | "error";
export type PuzzleMode = "global" | "spaced" | "repertoire";
export type MyOption = { label: string; value: string };

export type SpacedPuzzle = z.infer<typeof SpacedPuzzleSchema>;
export type SpacedPuzzleData = {
    puzzles: Record<string, SpacedPuzzle>;
};

export type FeedbackLine = {
    odds: string;
    line: string;
    move: string;
    fromNode: MovesTreeNode;
};

export type RepertoireFeedback = {
    lines: FeedbackLine[];
    checkedPositions: number;
    /** False when there were more positions that could have had a gap. */
    isComplete: boolean;
};

/** What the app knows about the signed-in user. Safe to send to the browser. */
export type SessionUser = {
    id: string;
    email: string;
    nickname: string | null;
    hasPassword: boolean;
    isVerified: boolean;
};

/** By repertoire id. Repertoires without moves aren't in it. */
export type RepertoirePreviews = Record<string, { fen: string; moves: string }>;

export type GameStats = z.infer<typeof GameStatsArgs>;
export type ColorStats = GameStats["white"];
/** A move that games reached, with all the moves before it. */
export type ReachedMove = ColorStats["moves"][number];
