"use client";

import {
    getDepth,
    getRatings,
    getTimeControls,
} from "@/components/utils/parseDbResponse";
import { DbRepertoire } from "@/lib/types/backend-types";
import { RepertoireData } from "@/lib/types/types";
import { createContext, ReactNode, useContext, useMemo } from "react";

const RepertoireContext = createContext<RepertoireData | null>(null);
export const RepertoireProvider = ({
    children,
    repertoireData,
    repertoireId,
}: {
    children: ReactNode;
    repertoireData: DbRepertoire;
    repertoireId: string;
}) => {
    const value = useMemo(
        () => ({
            id: repertoireId,
            paths: repertoireData.paths,
            drawings: repertoireData.drawings ?? {},
            canEdit: repertoireData.canEdit ?? false,
            isOwner: repertoireData.isOwner ?? false,
            timeControls: getTimeControls(repertoireData.timeControls),
            ratings: getRatings(repertoireData.ratings),
            depth: getDepth(repertoireData.depth),
            color: repertoireData.color || "white",
        }),
        [repertoireId, repertoireData]
    );

    return (
        <RepertoireContext.Provider value={value}>
            {children}
        </RepertoireContext.Provider>
    );
};
export const useRepertoire = () => {
    const context = useContext(RepertoireContext);
    if (!context) {
        throw new Error("Context is null!");
    }

    return context;
};
