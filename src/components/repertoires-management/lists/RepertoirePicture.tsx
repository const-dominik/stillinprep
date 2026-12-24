import StaticBoard from "@/components/board/StaticBoard";
import { FENToChessboard, initialBoard } from "@/lib/chess";
import { RepertoirePreviews } from "@/lib/types/types";
import { createContext, ReactNode, Suspense, use } from "react";

/** Arrives after the list itself, so the list never waits for it. */
export const PreviewsContext = createContext<Promise<RepertoirePreviews>>(
    Promise.resolve({})
);

const usePreview = (id: string) => use(use(PreviewsContext))[id];

type Color = "white" | "black";

const labels = { white: "White", black: "Black" };

const Board = ({ id, color }: { id: string; color: Color }) => {
    const preview = usePreview(id);

    return (
        <StaticBoard
            board={preview ? FENToChessboard(preview.fen) : initialBoard}
            flipped={color === "black"}
            label={labels[color]}
        />
    );
};

/** The opening of a repertoire, seen from the side it's for. */
export const RepertoirePicture = (props: { id: string; color: Color }) => (
    <Suspense
        fallback={
            <StaticBoard
                board={initialBoard}
                flipped={props.color === "black"}
                label={labels[props.color]}
            />
        }
    >
        <Board {...props} />
    </Suspense>
);

const Moves = ({ id, emptyText }: { id: string; emptyText: ReactNode }) =>
    usePreview(id)?.moves ?? emptyText;

/** The moves that lead to the picture. */
export const RepertoireMoves = ({
    id,
    emptyText = null,
}: {
    id: string;
    emptyText?: ReactNode;
}) => (
    <Suspense>
        <Moves id={id} emptyText={emptyText} />
    </Suspense>
);
